const root = document.documentElement
const theme = document.querySelector('#theme')
const language = document.querySelector('.language select')
const translatedLabels = document.querySelectorAll('[data-zh]')
const links = [...document.querySelectorAll('nav a')]
const sections = links.map(link => document.querySelector(link.hash))

function remember(key, value) {
  try { localStorage.setItem('ct-site-' + key, value) } catch {}
}

function labelTheme() {
  const dark = root.dataset.theme === 'dark'
  const label = root.lang === 'zh'
    ? (dark ? '切换到浅色模式' : '切换到深色模式')
    : (dark ? 'Switch to light mode' : 'Switch to dark mode')
  theme.title = label
  theme.setAttribute('aria-label', label)
  document.querySelector('[name=theme-color]').content = dark ? '#121917' : '#ffffff'
}

function setLanguage(lang) {
  root.lang = language.value = lang
  for (const element of translatedLabels) {
    element.dataset.en ??= element.getAttribute('aria-label')
    element.setAttribute('aria-label', element.dataset[lang])
  }
  labelTheme()
}

theme.hidden = language.parentElement.hidden = false
setLanguage(root.lang)
theme.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
  remember('theme', root.dataset.theme)
  labelTheme()
})
language.addEventListener('change', () => {
  setLanguage(language.value)
  remember('lang', root.lang)
})

// Two anchors can share the same scroll position on a tall screen.
function markSection() {
  const top = document.querySelector('header').offsetHeight
  const atEnd = scrollY + innerHeight >= root.scrollHeight - 2
  const target = links.findIndex(link => link.hash === location.hash)
  const positions = sections.map(section => section.getBoundingClientRect().top)
  let current = 0
  positions.forEach((position, index) => {
    if (position <= top + 64) current = index
  })
  if (atEnd && scrollY > 0) {
    current = target >= 0 && positions[target] >= top - 1 ? target : sections.length - 1
  } else if (location.hash === '#faq' && positions[target] <= Math.max(top + 64, innerHeight - 420)) {
    current = target
  }
  if (!links[current].hasAttribute('aria-current')) {
    links.forEach(link => link.removeAttribute('aria-current'))
    links[current].setAttribute('aria-current', 'location')
  }
}
window.addEventListener('hashchange', markSection)
window.addEventListener('scroll', markSection, { passive: true })
new ResizeObserver(markSection).observe(document.body)
markSection()
