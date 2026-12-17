import { CrayonFilter } from '../components/crayon/CrayonFilter'
import { CrayonNav } from '../components/crayon/CrayonNav'
import { ScribbleTransition } from '../components/crayon/ScribbleTransition'
import { ShiroGuide } from '../components/crayon/ShiroGuide'
import type { CardId } from '../config/cards'
import { ExperienceBusRoute } from './sections/ExperienceBusRoute'
import { NotesPictureDiary } from './sections/NotesPictureDiary'
import { ProjectsCinema } from './sections/ProjectsCinema'
import { ResumeKinderFile } from './sections/ResumeKinderFile'
import '../components/crayon/crayon.css'

const sections = {
  projects: ProjectsCinema,
  experience: ExperienceBusRoute,
  notes: NotesPictureDiary,
  resume: ResumeKinderFile,
}

export function SectionPage({ id }: { id: CardId }) {
  const Section = sections[id]
  return (
    <ScribbleTransition>
      <CrayonFilter />
      <CrayonNav id={id} />
      <Section />
      <ShiroGuide />
    </ScribbleTransition>
  )
}
