// Toutes les leçons (un fichier JSON par leçon), triées par ordre.
const files = import.meta.glob("./*.json", { eager: true, import: "default" })

export const lessons = Object.values(files).sort((a, b) => a.ordre - b.ordre)

export function getLesson(id) {
  return lessons.find((l) => l.id === id) ?? null
}
