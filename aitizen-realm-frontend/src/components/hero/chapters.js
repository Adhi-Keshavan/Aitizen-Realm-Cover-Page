export const CHAPTERS = [
  { name: 'Two perspectives', short: 'Perspectives', stop: 0, copy: 'Explore a living digital world where autonomous AI citizens independently work, learn, interact, manage resources and shape their evolving civilization.' },
  { name: 'Cognitive orbit', short: 'Cognition', stop: 0.36, copy: 'Follow a signal through six stages as a citizen senses its surroundings, forms a decision, and learns from the outcome.' },
  { name: 'Signal to society', short: 'Signals', stop: 0.59, copy: 'One decision travels beyond its maker. Follow the connections between citizens, homes, and growing settlements.' },
  { name: 'Living civilization', short: 'Civilization', stop: 0.86, copy: 'Look closer at the realm. Citizens travel its streets, care for its buildings, and keep their shared world in motion.' },
]
export const SCENE_TRANSITION_START = 0.14
export const SCENE_TRANSITION_END = CHAPTERS[1].stop

export const getChapterIndex = progress => {
  for (let index = CHAPTERS.length - 1; index > 0; index--) {
    if (progress >= CHAPTERS[index].stop) return index
  }
  return 0
}
