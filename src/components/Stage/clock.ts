// Tasks re-enlist only while moving. Asset decode, input and state changes
// can all wake the same clock without starting parallel frame loops.
type Task = (now: number) => void

export class FrameClock {
  private tasks = new Set<Task>()
  private frame = 0

  request = (task: Task) => {
    this.tasks.add(task)
    if (!this.frame) this.frame = requestAnimationFrame(this.flush)
  }

  cancel = (task: Task) => {
    this.tasks.delete(task)
    if (!this.tasks.size) {
      cancelAnimationFrame(this.frame)
      this.frame = 0
    }
  }

  private flush = (now: number) => {
    this.frame = 0
    const batch = [...this.tasks]
    for (const task of batch) {
      if (this.tasks.delete(task)) task(now)
    }
  }
}
