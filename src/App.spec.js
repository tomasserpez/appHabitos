import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import App from './App.vue'

describe('App', () => {
  it('muestra el título y la fecha de hoy', () => {
    const w = mount(App)
    expect(w.text()).toContain('appHabitos')
    expect(w.text()).toMatch(/Hoy: \d{4}-\d{2}-\d{2}/)
  })
})
