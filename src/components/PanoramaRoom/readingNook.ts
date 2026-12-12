import { CylinderGeometry, Mesh, PlaneGeometry, PointLight, type Object3D } from 'three'
import { roomModel, type Track } from './roomModel'
import { readingSeat, shiroSeat } from './roomPalette'
import type { RoomFinish } from './roomToon'
import { fibres, textileTexture } from './textilePatterns'

// Trace the seated pose in the reference's pixel coordinates. Keep the white
// coat opaque and the space around the ears, paws and curled tail transparent.
function drawShiro(ctx: CanvasRenderingContext2D) {
  ctx.translate(-144, -100)
  ctx.lineWidth = 12
  ctx.strokeStyle = '#181313'
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const coat = '#FFFEFC'
  const scarf = '#BBE6FA'
  function paint(path: string, fill?: string) {
    const shape = new Path2D(path)
    if (fill) {
      ctx.fillStyle = fill
      ctx.fill(shape)
    }
    ctx.stroke(shape)
  }

  // Tail, haunches and the two front paws.
  paint('M400 638 Q353 665 329 655 C296 655 267 645 279 613 C289 572 355 543 380 562 C323 579 337 633 383 626 Z', coat)
  paint(`M481 484 C471 512 473 542 455 551 Q411 572 389 610
    C363 657 401 674 439 669 L499 666 Q501 683 524 683 Q548 685 552 664
    L603 662 Q606 686 627 683 Q643 681 651 663 L697 663
    Q733 664 725 634 Q722 592 684 557 C657 529 706 490 672 421 Z`, coat)
  paint('M499 666 Q500 627 495 598 M552 664 Q559 642 556 622 M603 662 L601 617 M651 663 Q662 631 656 598')
  paint('M487 481 Q458 551 392 531 Q420 483 487 481 Z', scarf)
  paint('M478 477 C486 508 568 525 614 549 Q706 479 671 418 Z', scarf)

  // The head tilts toward the longer ear. The brows and eyes follow that tilt.
  paint(`M700 143 Q733 105 770 130 C805 154 845 152 876 212
    C906 273 853 315 799 256 Z`, coat)
  paint(`M326 236 C289 223 257 253 232 297 C200 334 133 401 177 444
    C218 483 274 445 281 381 Q286 315 315 267
    Q283 316 283 364 C281 415 314 462 350 465 Q392 487 429 479
    C480 498 496 457 543 464 Q587 469 646 438 Q703 416 720 402
    Q754 398 779 357 Q807 329 801 281 Q799 218 757 181
    C737 151 682 133 654 126 Q630 113 593 125 Q548 119 510 140
    Q461 132 419 170 Q368 182 326 236 Z`, coat)
  paint('M329 348 C313 278 397 210 454 291 M610 228 C593 158 666 100 718 192')
  ctx.fillStyle = ctx.strokeStyle
  for (const [x, y] of [[401, 358], [688, 259]]) {
    ctx.beginPath()
    ctx.ellipse(x, y, 13, 15, -0.3, 0, 2 * Math.PI)
    ctx.fill()
  }
  ctx.fill(new Path2D(`M526 380 C537 373 549 380 560 374 Q573 366 589 363
    C613 349 622 340 631 353 Q642 371 597 381 Q585 400 564 390
    C532 422 509 393 526 380 Z`))
}

export function createShiroLamp(parent: Object3D, track: Track, finish: RoomFinish, anisotropy: number) {
  const { group, mesh } = roomModel(track, finish)
  const root = group(parent, [...shiroSeat], Math.atan2(-shiroSeat[0], -shiroSeat[2]))
  const map = track(textileTexture(760, 600, anisotropy, drawShiro))
  const material = finish('#FFFFFF', { style: 'flat', map, transparent: true, alphaTest: 0.06 })
  material.userData.lampEmissive = true
  // Match the boy's upright illustrated plane, with the paw line on the rug.
  const scale = 0.56 / 600
  const portrait = mesh(root, track(new PlaneGeometry(760 * scale, 600 * scale)), material, [0, 289 * scale, 0])
  portrait.renderOrder = 7 // Keep the linework and scarf in front of the additive halo.
  const ctx = map.image.getContext('2d')!
  portrait.userData.hitTest = (u: number, v: number) =>
    ctx.getImageData(Math.floor(u * 760), Math.floor((1 - v) * 600), 1, 1).data[3] >= 24
  const light = track(new PointLight('#FFBE71', 0, 1.45, 1.45))
  light.position.set(0, 0.35, -0.05)
  root.add(light)
  return { root, material, light }
}

export function createLandscape(parent: Object3D, track: Track, finish: RoomFinish, anisotropy: number) {
  const { group, box, mesh } = roomModel(track, finish)
  const frame = group(parent, [-2.82, 1.76, 3.771], Math.PI)
  box(frame, [0.94, 0.76, 0.046], [0, 0, 0], finish('#A16A42'), 0.009)
  const print = track(textileTexture(940, 760, anisotropy, ctx => {
    ctx.fillStyle = '#FFF9E9'
    ctx.fillRect(0, 0, 940, 760)
    ctx.beginPath()
    ctx.rect(80, 80, 780, 600)
    ctx.clip()
    const sky = ctx.createLinearGradient(0, 80, 0, 470)
    sky.addColorStop(0, '#86B9CB')
    sky.addColorStop(1, '#FCE5BF')
    ctx.fillStyle = sky
    ctx.fillRect(80, 80, 780, 600)
    ctx.fillStyle = '#FFDC7B'
    ctx.beginPath()
    ctx.arc(595, 294, 98, 0, 2 * Math.PI)
    ctx.fill()
    function ridge(color: string, path: string) {
      ctx.fillStyle = color
      ctx.fill(new Path2D(path + ' L860 680 H80 Z'))
    }
    ridge('#819FA0', 'M80 400 Q220 240 400 392 T860 342')
    ridge('#537D83', 'M80 475 Q248 532 528 420 T860 385')
    ridge('#ADC48C', 'M80 408 C380 392 510 610 860 528')
    ridge('#38716A', 'M80 624 C300 569 560 615 860 444')
    ctx.strokeStyle = '#394F5C'
    ctx.lineWidth = 8
    ctx.lineCap = 'round'
    ctx.stroke(new Path2D('M253 200 q24 0 36 20 q6 -22 31 -29 M352 242 q18 -5 29 11 q7 -18 21 -22'))
  }))
  const paper = finish('#FFFFFF', { style: 'flat', map: print })
  paper.userData.galleryPrint = true
  mesh(frame, track(new PlaneGeometry(0.89, 0.71)), paper, [0, 0, 0.024])
}

export function pleatedSilk(track: Track, anisotropy: number) {
  return track(textileTexture(768, 8, anisotropy, ctx => {
    for (let x = 0; x < 768; x += 16) {
      const pleat = ctx.createLinearGradient(x, 0, x + 16, 0)
      pleat.addColorStop(0, '#DEC7AB')
      pleat.addColorStop(0.22, '#F1E2CF')
      pleat.addColorStop(0.66, '#FFFCF6')
      pleat.addColorStop(1, '#DEC7AB')
      ctx.fillStyle = pleat
      ctx.fillRect(x, 0, 16, 8)
    }
  }))
}

export function createReadingRug(parent: Object3D, track: Track, finish: RoomFinish, anisotropy: number) {
  const map = track(textileTexture(1024, 1024, anisotropy, ctx => {
    ctx.fillStyle = '#FFF1CF'
    ctx.fillRect(0, 0, 1024, 1024)
    function border(radius: number, width: number, color: string) {
      ctx.beginPath()
      ctx.arc(512, 512, radius, 0, Math.PI * 2)
      ctx.strokeStyle = color
      ctx.lineWidth = width
      ctx.stroke()
    }
    border(493, 41, '#E2AE67')
    border(452, 5, '#D9A66C')
    ctx.setLineDash([12, 8])
    border(492, 4, '#FFF2CD')
    ctx.globalAlpha = 0.12
    ctx.fillStyle = ctx.createPattern(fibres('fleece'), 'repeat')!
    ctx.fillRect(0, 0, 1024, 1024)
  }))
  // Keep the binding and stitches parallel to the gently scalloped edge.
  const depth = readingSeat[1]
  const shape = track(new CylinderGeometry(1, 1, depth, 192))
  const pos = shape.getAttribute('position')
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i)
    const radius = 1.005 + 0.028 * Math.cos(12 * Math.atan2(z, x))
    pos.setXYZ(i, radius * x, pos.getY(i), radius * z)
  }
  shape.computeVertexNormals()
  const cloth = finish.fabric({ map, roughness: 1, emissive: '#FFDFB3', emissiveIntensity: 0.09 })
  const edging = finish('#C78E58')
  const rug = new Mesh(shape, [edging, cloth, edging])
  rug.position.set(readingSeat[0] + 0.14, depth / 2, readingSeat[2] + 0.09)
  rug.receiveShadow = true
  parent.add(rug)
}
