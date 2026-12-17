import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import { Draggable } from 'gsap/Draggable'
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin'
import { Flip } from 'gsap/Flip'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'

gsap.registerPlugin(useGSAP, Draggable, DrawSVGPlugin, Flip, MotionPathPlugin, ScrollTrigger, SplitText)

export const motionQuery = '(prefers-reduced-motion: no-preference)'
export { gsap, useGSAP, Draggable, Flip, ScrollTrigger, SplitText }
