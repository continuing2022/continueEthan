import {
  BackSide, Color, DataTexture, InstancedMesh, Mesh, MeshStandardMaterial, type MeshStandardMaterialParameters, MeshToonMaterial, NearestFilter,
  PlaneGeometry, RedFormat, ShaderChunk, Vector2, Vector3, Vector4, type MeshToonMaterialParameters,
} from 'three'
import type { Track, WindowRect } from './roomModel'
import { roomPalette } from './roomPalette'

type FinishOptions = MeshToonMaterialParameters & { style?: 'wall' | 'wallpaper' | 'floor' | 'glint' | 'flat' }
export interface RoomFinish {
  (color: string, options?: FinishOptions): MeshToonMaterial
  fabric(options: MeshStandardMaterialParameters): MeshStandardMaterial
}

// Shinkai palette: shadows lean cool twilight-blue/violet, light leans warm golden cream.
const defaultPurple = '#7E9CCB'
const defaultGold = '#FFF1CC'
const dotInk = new Color('#6B7DAA')

// Large painted surfaces use a continuous light response to avoid bands around room lamps.
const wallIrradiance = `
  vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
    return vec3( 0.4 + 0.6 * max( 0.0, dot( normal, lightDirection ) ) );
  }
`

// Clip the window light before applying Three's furniture and window-frame shadows.
const toonLights = ShaderChunk.lights_fragment_begin
  .replace('getDirectionalLightInfo( directionalLight, directLight );', `
    getDirectionalLightInfo( directionalLight, directLight );
    directLight.color *= windowVisibility;
    directLight.visible = directLight.visible && windowVisibility > 0.0;`)
  .replace(
    /directLight\.color \*= \( directLight.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^;]+;/,
    line => line.replace('directLight.color *=', 'windowShadow =') + '\n\t\tdirectLight.color *= windowShadow;',
  )

// Wrap diffuse light around soft fibres without the hard edge of a plastic highlight.
const fabricLights = ShaderChunk.lights_physical_pars_fragment.replace(
  'reflectedLight.directDiffuse += irradiance * diffuseBRDF',
  'reflectedLight.directDiffuse += (0.46 + 0.54 * dotNL) * directLight.color * diffuseBRDF',
)

const windowLight = `
  uniform vec4 roomWindowBounds;
  uniform float roomWindowX;
  uniform float roomCurtainX;
  uniform vec2 roomCurtainOpening;
  uniform vec2 roomSunSlope;

  float getWindowLight( vec3 viewPosition ) {
    // Undo the camera transform so this projection stays fixed while looking around.
    vec3 position = cameraPosition - ( vec4( viewPosition, 0.0 ) * viewMatrix ).xyz;
    float depth = roomWindowX - position.x;
    vec2 entry = position.yz + depth * roomSunSlope;
    vec2 edge = min( entry - roomWindowBounds.xy, roomWindowBounds.zw - entry );
    float feather = 0.09 + 0.025 * max( depth, 0.0 );
    float aperture = smoothstep( 0.0, feather, min( edge.x, edge.y ) );

    // Project to the curtain plane too. The cloth still transmits some light.
    float curtainZ = position.z + ( roomCurtainX - position.x ) * roomSunSlope.y;
    float clearance = min( curtainZ - roomCurtainOpening.x, roomCurtainOpening.y - curtainZ );
    float transmission = mix( 0.24, 1.0, smoothstep( 0.0, feather, clearance ) );
    transmission = mix( transmission, 1.0, step( roomCurtainX, position.x ) );
    return step( 0.0, depth ) * aperture * transmission;
  }
`

const distanceAwareHull = ShaderChunk.project_vertex.replace(
  'mvPosition = modelViewMatrix * mvPosition;',
  `mvPosition = modelViewMatrix * mvPosition;
    float inkFalloff = mix( 1.0, 0.72, smoothstep( 2.0, 6.0, -mvPosition.z ) );
    // BackSide already flipped the vertex normal, so subtract it to move outward.
    mvPosition.xyz -= normalize( transformedNormal ) * roomInkWidth * inkFalloff;`,
)

export function createRoomToon(track: Track, window: WindowRect) {
  const ramp = track(new DataTexture(new Uint8Array([150, 205, 255]), 3, 1, RedFormat))
  ramp.magFilter = NearestFilter
  ramp.minFilter = NearestFilter
  ramp.generateMipmaps = false
  ramp.needsUpdate = true

  const daylight = { value: 1 }
  const pixelRatio = { value: 1 }
  const windowBounds = { value: new Vector4(window.yMin, window.zMin, window.yMax, window.zMax) }
  const windowX = { value: window.x }
  const curtainX = { value: window.x }
  const curtainOpening = { value: new Vector2(window.zMin, window.zMax) }
  const sunSlope = { value: new Vector2() }
  const shadeColor = new Color(defaultPurple)
  const lightColor = new Color(defaultGold)

  function finish(color: string, { style, ...options }: FinishOptions = {}) {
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

    material.onBeforeCompile = roomLighting(style)
    return material
  }

  // Retain the room's window projection, palette and shadows on PBR cloth.
  finish.fabric = (options: MeshStandardMaterialParameters) => {
    const material = track(new MeshStandardMaterial({ ...options, metalness: 0 }))
    material.onBeforeCompile = roomLighting('fabric')
    material.customProgramCacheKey = () => 'room-fabric'
    return material
  }

  function roomLighting(style: FinishOptions['style'] | 'fabric'): MeshToonMaterial['onBeforeCompile'] {
    return shader => {
      shader.uniforms.roomDaylight = daylight
      shader.uniforms.roomPixelRatio = pixelRatio
      shader.uniforms.roomPurple = { value: shadeColor }
      shader.uniforms.roomGold = { value: lightColor }
      shader.uniforms.roomDotInk = { value: dotInk }
      shader.uniforms.roomWindowBounds = windowBounds
      shader.uniforms.roomWindowX = windowX
      shader.uniforms.roomCurtainX = curtainX
      shader.uniforms.roomCurtainOpening = curtainOpening
      shader.uniforms.roomSunSlope = sunSlope
      const include = style === 'fabric' ? '#include <lights_physical_pars_fragment>' : '#include <gradientmap_pars_fragment>'
      shader.fragmentShader = shader.fragmentShader
        .replace(include, `
          ${style === 'wall' || style === 'wallpaper' ? wallIrradiance : style === 'fabric' ? fabricLights : include}
          uniform float roomDaylight;
          uniform float roomPixelRatio;
          uniform vec3 roomPurple;
          uniform vec3 roomGold;
          uniform vec3 roomDotInk;
          ${windowLight}`)
        .replace('#include <lights_fragment_begin>', `
          float windowVisibility = roomDaylight > 0.0 ? getWindowLight( vViewPosition ) : 0.0;
          float windowShadow = 1.0;
          ${toonLights}`)
        .replace('#include <opaque_fragment>', `
          ${style === 'glint' ? 'float whitePatch = 0.0;' : ''}
          #if NUM_DIR_LIGHTS > 0
            vec3 windowDirection = directionalLights[0].direction;
            float sunCoverage = windowVisibility * windowShadow;
            float windowFacing = smoothstep( 0.0, 0.6, dot( geometryNormal, windowDirection ) );
            float inLight = sunCoverage * windowFacing;
            vec3 paperLight = outgoingLight - totalEmissiveRadiance;
            vec3 lumaWeights = vec3( 0.2126, 0.7152, 0.0722 );
            float surfaceLuma = dot( paperLight, lumaWeights );
            vec3 purpleInk = roomPurple * min( 1.0, surfaceLuma / dot( roomPurple, lumaWeights ) );
            paperLight = mix( paperLight, purpleInk, ( 1.0 - inLight ) * 0.08 * roomDaylight );
            paperLight = mix( paperLight, roomGold, inLight * 0.12 * roomDaylight );
            ${style === 'wallpaper' ? 'paperLight = mix( paperLight, diffuseColor.rgb, 0.56 * roomDaylight );' : ''}
            ${style === 'floor' ? `
              vec2 screen = gl_FragCoord.xy / roomPixelRatio;
              float dotRadius = length( mod( screen, 6.0 ) - 3.0 );
              float screenAA = 0.5 / roomPixelRatio;
              float dotCoverage = 1.0 - smoothstep( 1.1 - screenAA, 1.1 + screenAA, dotRadius );
              paperLight = mix( paperLight, roomDotInk, 0.045 * dotCoverage * ( 1.0 - sunCoverage ) * roomDaylight );
            ` : ''}
            ${style === 'glint' ? `
              vec3 halfVector = normalize( windowDirection + geometryViewDir );
              whitePatch = step( 0.985, dot( geometryNormal, halfVector ) ) * inLight;
            ` : ''}
            outgoingLight = paperLight + totalEmissiveRadiance;
          #endif
          #include <opaque_fragment>`)
      if (style === 'fabric') {
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <map_fragment>', `
            #include <map_fragment>
            #ifdef USE_BUMPMAP
            float nap = texture2D( bumpMap, vBumpMapUv ).r;
            diffuseColor.rgb *= 1.0 + 0.16 * (nap - 0.5);
            #endif`)
          .replace('#include <aomap_fragment>', `
            #ifdef PLUSH_PILE
            float fuzz = pow(1.0 - saturate(dot(geometryNormal, geometryViewDir)), 2.5);
            reflectedLight.indirectDiffuse += fuzz * (diffuseColor.rgb + 0.05) * vec3(0.34, 0.29, 0.21);
            #endif
            // A broad sky gradient for the folds, fixed in room space while panning.
            vec3 worldN = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
            float sky = dot( worldN, vec3(0.62, 0.65, -0.44) );
            reflectedLight.indirectDiffuse *= 0.83 + 0.33 * sky;
            reflectedLight.indirectDiffuse += 0.14 * roomDaylight * diffuseColor.rgb;
            #include <aomap_fragment>
            #ifdef USE_AOMAP
            reflectedLight.directDiffuse *= mix(1.0, ambientOcclusion, 0.45);
            #endif`)
      }
      if (style === 'glint') {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <tonemapping_fragment>',
          '#include <tonemapping_fragment>\ngl_FragColor.rgb = mix( gl_FragColor.rgb, vec3( 1.0 ), whitePatch * roomDaylight );',
        )
      }
    }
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

    const material = mesh.userData.paperBacking ? paperInk : mesh.userData.fineInk || length < 0.34 || thickness < 0.085 ? fineInk : regularInk
    const hull = new Mesh(mesh.geometry, material)
    hull.name = 'toon-outline'
    mesh.add(hull)
  }

  return { finish, outline, daylight, pixelRatio, shadeColor, lightColor, curtainX, curtainOpening, sunSlope }
}

export function cloneToonFinish(material: MeshToonMaterial, track: Track) {
  const clone = track(material.clone())
  clone.onBeforeCompile = material.onBeforeCompile
  clone.customProgramCacheKey = material.customProgramCacheKey
  return clone
}
