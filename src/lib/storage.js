// wrapper that prefers window.storage if available, else falls back to localStorage
export const storage = {
  async get(key) {
    try {
      if (window.storage && window.storage.get) {
        const v = await window.storage.get(key)
        return typeof v === 'string' ? JSON.parse(v) : v
      }
    } catch (e) {}
    try {
      const v = localStorage.getItem(key)
      return v ? JSON.parse(v) : null
    } catch (e) { return null }
  },
  async set(key, value) {
    try {
      const s = typeof value === 'string' ? value : JSON.stringify(value)
      if (window.storage && window.storage.set) {
        await window.storage.set(key, s)
        return true
      }
    } catch (e) {}
    try {
      localStorage.setItem(key, JSON.stringify(value))
      return true
    } catch (e) { return false }
  }
}
