import {
  BackSide, Color, DataTexture, InstancedMesh, Mesh, MeshToonMaterial, NearestFilter,
  PlaneGeometry, RedFormat, ShaderChunk, Vector3, type MeshToonMaterialParameters,
} from 'three'
import type { Track } from './roomModel'
import { roomPalette } from './roomPalette'

type FinishOptions = MeshToonMaterialParameters & { style?: 'floor' | 'glint' | 'flat' }
export type RoomFinish = (color: string, options?: FinishOptions) => MeshToonMaterial

// Shinkai palette: shadows lean cool twilight-blue/violet, light leans warm golden cream.
const defaultPurple = '#7E9CCB'
const defaultGold = '#FFF1CC'
const dotInk = new Color('#6B7DAA')

// Reuse Three's directional shadow lookup for both the light and the ink.
const toonLights = ShaderChunk.lights_fragment_begin.replace(
  /directLight\.color \*= \( directLight.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^;]+;/,
  line => line.replace('directLight.color *=', 'windowVisibility =') + '\n\t\tdirectLight.color *= windowVisibility;',
)

const distanceAwareHull = ShaderChunk.project_vertex.replace(
  'mvPosition = modelViewMatrix * mvPosition;',
  `mvPosition = modelViewMatrix * mvPosition;
    float inkFalloff = mix( 1.0, 0.72, smoothstep( 2.0, 6.0, -mvPosition.z ) );
    // BackSide already flipped the vertex normal, so subtract it to move outward.
    mvPosition.xyz -= normalize( transformedNormal ) * roomInkWidth * inkFalloff;`,
)

export function createRoomToon(track: Track) {
  const ramp = track(new DataTexture(new Uint8Array([150, 205, 255]), 3, 1, RedFormat))
  ramp.magFilter = NearestFilter
  ramp.minFilter = NearestFilter
  ramp.generateMipmaps = false
  ramp.needsUpdate = true

  const daylight = { value: 1 }
  const pixelRatio = { value: 1 }
  const shadeColor = new Color(defaultPurple)
  const lightColor = new Color(defaultGold)

  const finish: RoomFinish = (color, { style, ...options } = {}) => {
    const material = track(new MeshToonMaterial({ color, gradientMap: ramp, ...options }))
    material.customProgramCacheKey = () => style ?? 'room-toon'
    if (style === 'flat') {
      material.toneMapped = false
      material.onBeforeCompile = shader => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          'outgoingLight = diffuseColor.rgb + totalEmissiveRadiance;\n#include <opaque_fragment>',
        )
      }
      return material
    }

    material.onBeforeCompile = shader => {
      shader.uniforms.roomDaylight = daylight
      shader.uniforms.roomPixelRatio = pixelRatio
      shader.uniforms.roomPurple = { value: shadeColor }
      shader.uniforms.roomGold = { value: lightColor }
      shader.uniforms.roomDotInk = { value: dotInk }
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <gradientmap_pars_fragment>', `#include <gradientmap_pars_fragment>
          uniform float roomDaylight;
          uniform float roomPixelRatio;
          uniform vec3 roomPurple;
          uniform vec3 roomGold;
          uniform vec3 roomDotInk;`)
        .replace('#include <lights_fragment_begin>', `float windowVisibility = 1.0;\n${toonLights}`)
        .replace('#include <opaque_fragment>', `
          ${style === 'glint' ? 'float whitePatch = 0.0;' : ''}
          #if NUM_DIR_LIGHTS > 0
            vec3 windowDirection = directionalLights[0].direction;
            float windowFacing = dot( geometryNormal, windowDirection );
            float inShade = 1.0 - windowVisibility * step( -0.3333, windowFacing );
            float inLight = windowVisibility * step( 0.3333, windowFacing );
            vec3 paperLight = outgoingLight - totalEmissiveRadiance;
            vec3 lumaWeights = vec3( 0.2126, 0.7152, 0.0722 );
            float surfaceLuma = dot( paperLight, lumaWeights );
            vec3 purpleInk = roomPurple * min( 1.0, surfaceLuma / dot( roomPurple, lumaWeights ) );
            paperLight = mix( paperLight, purpleInk, inShade * 0.34 * roomDaylight );
            paperLight = mix( paperLight, roomGold, inLight * 0.27 * roomDaylight );
            ${style === 'floor' ? `
              vec2 screen = gl_FragCoord.xy / roomPixelRatio;
              float dotRadius = length( mod( screen, 6.0 ) - 3.0 );
              float screenAA = 0.5 / roomPixelRatio;
              float dotCoverage = 1.0 - smoothstep( 1.1 - screenAA, 1.1 + screenAA, dotRadius );
              float floorShadow = 1.0 - step( 0.5, windowVisibility );
              paperLight = mix( paperLight, roomDotInk, 0.12 * dotCoverage * floorShadow * roomDaylight );
            ` : ''}
            ${style === 'glint' ? `
              vec3 halfVector = normalize( windowDirection + geometryViewDir );
              whitePatch = step( 0.985, dot( geometryNormal, halfVector ) );
            ` : ''}
            outgoingLight = paperLight + totalEmissiveRadiance;
          #endif
          #include <opaque_fragment>`)
      if (style === 'glint') {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <tonemapping_fragment>',
          '#include <tonemapping_fragment>\ngl_FragColor.rgb = mix( gl_FragColor.rgb, vec3( 1.0 ), whitePatch * roomDaylight );',
        )
      }
    }
    return material
  }

  function ink(width: number) {
    const material = finish(roomPalette.ink, { side: BackSide, style: 'flat' })
    const flatInk = material.onBeforeCompile
    material.customProgramCacheKey = () => 'room-hull'
    material.onBeforeCompile = function (shader, renderer) {
      flatInk.call(this, shader, renderer)
      shader.uniforms.roomInkWidth = { value: width }
      shader.vertexShader = `uniform float roomInkWidth;\n` +
        shader.vertexShader.replace('#include <project_vertex>', distanceAwareHull)
    }
    return material
  }

  const regularInk = ink(0.008)
  const fineInk = ink(0.004)
  const paperInk = ink(0.011)
  const size = new Vector3()
  const worldScale = new Vector3()

  function outline(mesh: Mesh) {
    if (mesh instanceof InstancedMesh || mesh.geometry instanceof PlaneGeometry || mesh.userData.noOutline) return
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
    mesh.getWorldScale(worldScale)
    mesh.geometry.boundingBox!.getSize(size).multiply(worldScale)
    const length = Math.max(size.x, size.y, size.z)
    const thickness = Math.min(size.x, size.y, size.z)
    if (length < 0.04 || thickness < 0.0001) return

    const material = mesh.userData.paperBacking ? paperInk : length < 0.34 || thickness < 0.085 ? fineInk : regularInk
    const hull = new Mesh(mesh.geometry, material)
    hull.name = 'toon-outline'
    mesh.add(hull)
  }

  return { finish, outline, daylight, pixelRatio, shadeColor, lightColor }
}

export function cloneToonFinish(material: MeshToonMaterial, track: Track) {
  const clone = track(material.clone())
  clone.onBeforeCompile = material.onBeforeCompile
  clone.customProgramCacheKey = material.customProgramCacheKey
  return clone
}
