const root = document.documentElement
const theme = document.querySelector('#theme')
const language = document.querySelector('.language')
const languageTrigger = document.querySelector('#language-trigger')
const languageMenu = document.querySelector('#language-menu')
const languages = [...languageMenu.querySelectorAll('[role="menuitemradio"]')]
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
// English lives in the static pages. Keep their original markup for switching back.
const originals = new Map()
for (const element of document.querySelectorAll('[data-i18n],[data-label],[data-alt]')) {
  const {i18n, label, alt} = element.dataset
  const attribute = label ? 'aria-label' : alt ? 'alt' : null
  originals.set(element, {
    key: i18n || label || alt,
    attribute,
    english: attribute ? element.getAttribute(attribute) : element.innerHTML
  })
}
let messages = {}
let requestedLanguage
let languageTransition
function remember(key, value) {
  try { localStorage.setItem('ct-site-' + key, value) } catch {}
}

function labelTheme() {
  const dark = root.dataset.theme === 'dark'
  const label = dark ? messages.lightMode || 'Switch to light mode' : messages.darkMode || 'Switch to dark mode'
  theme.title = label
  theme.setAttribute('aria-checked', String(!dark))
  document.querySelector('[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--paper').trim()
}

// Let the browser cache the small language modules while the menu is in use.
const loadLanguage = lang => import('./locales/' + lang + '.js')
function warmLanguages() {
  language.removeEventListener('pointerenter', warmLanguages)
  language.removeEventListener('focusin', warmLanguages)
  if (navigator.connection?.saveData) return
  for (const {lang} of languages) {
    if (lang !== 'en' && lang !== root.lang) loadLanguage(lang).catch(() => {})
  }
}
language.addEventListener('pointerenter', warmLanguages)
language.addEventListener('focusin', warmLanguages)

// Track the block near the top of the reading area, even after scrolling past a deep link.
function readingPosition() {
  const top = document.querySelector('header').offsetHeight
  if (scrollY < 24) return
  const blocks = document.querySelectorAll('main h1, main h2, main p, .manual li, .choices li, .picker, .showcase, .large-art')
  let closest
  for (const block of blocks) {
    const rect = block.getBoundingClientRect()
    if (rect.bottom <= top || rect.top >= innerHeight) continue
    const distance = Math.abs(rect.top - (top + 48))
    if (!closest || distance < closest.distance) closest = {block, y:rect.top, distance}
  }
  return closest
}

function applyLanguage(lang, translation, restoring) {
  const position = !restoring && readingPosition()
  messages = translation
  for (const [element, {key, attribute, english}] of originals) {
    const value = messages[key] ?? english
    if (attribute) element.setAttribute(attribute, value)
    else if (english.includes('<') || value.includes('<')) element.innerHTML = value
    else element.textContent = value
  }
  root.lang = lang
  delete root.dataset.restoreLang
  if (!restoring) remember('lang', lang)
  for (const option of languages) option.setAttribute('aria-checked', String(option.lang === lang))
  if (!document.body.classList.contains('landing')) {
    document.title = document.querySelector('nav [aria-current]').textContent + ' · Campus Tutor'
  }
  labelTheme()
  language.dispatchEvent(new Event('change'))
  if (position) {
    const delta = position.block.getBoundingClientRect().top - position.y
    if (Math.abs(delta) > 1) window.scrollBy({top:delta, behavior:'instant'})
  } else if (restoring && location.hash) {
    document.querySelector('.manual h2:target')?.scrollIntoView({behavior:'instant'})
  }
}

async function setLanguage(lang, restoring = false) {
  const option = languages.find(item => item.lang === lang)
  if (!option) return
  requestedLanguage = lang
  languageTransition?.skipTransition()
  languageTrigger.removeAttribute('aria-busy')
  if (lang === root.lang) {
    delete root.dataset.restoreLang
    return
  }
  let translation
  if (!restoring) languageTrigger.setAttribute('aria-busy', 'true')
  try {
    translation = lang === 'en' ? {} : (await loadLanguage(lang)).default
  } catch {
    if (lang === requestedLanguage) {
      delete root.dataset.restoreLang
      if (!restoring && document.activeElement === languageTrigger) openLanguages(option)
    }
    return
  } finally {
    if (lang === requestedLanguage) languageTrigger.removeAttribute('aria-busy')
  }
  if (lang !== requestedLanguage) return
  if (restoring || reduced.matches) {
    applyLanguage(lang, translation, restoring)
    return
  }
  if (!document.startViewTransition) {
    applyLanguage(lang, translation, false)
    document.querySelector('main').animate?.([{opacity:.78}, {opacity:1}], {duration:140, easing:'ease-out'})
    return
  }
  languageTransition = document.startViewTransition(() => {
    if (requestedLanguage === lang) applyLanguage(lang, translation, false)
  })
}

labelTheme()
theme.hidden = language.hidden = false
try { setLanguage(localStorage.getItem('ct-site-lang'), true) } catch {}
theme.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
  remember('theme', root.dataset.theme)
  labelTheme()
})
function openLanguages(option) {
  languageMenu.hidden = false
  languageTrigger.setAttribute('aria-expanded', 'true')
  option.focus({preventScroll:true})
}
function closeLanguages(restoreFocus = false) {
  languageMenu.hidden = true
  languageTrigger.setAttribute('aria-expanded', 'false')
  if (restoreFocus) languageTrigger.focus({preventScroll:true})
}
languageTrigger.addEventListener('click', () => {
  if (languageMenu.hidden) openLanguages(languages.find(option => option.lang === root.lang))
  else closeLanguages()
})
for (const option of languages) {
  option.addEventListener('click', () => {
    setLanguage(option.lang)
    closeLanguages(true)
  })
}
language.addEventListener('keydown', event => {
  const {key} = event
  if (key === 'ArrowDown' || key === 'ArrowUp') {
    event.preventDefault()
    const step = key === 'ArrowDown' ? 1 : -1
    const index = languages.indexOf(event.target)
    const next = index === -1 ? (step === 1 ? 0 : -1) : (index + step) % languages.length
    openLanguages(languages.at(next))
  } else if (!languageMenu.hidden) {
    if (key === 'Home' || key === 'End') {
      event.preventDefault()
      openLanguages(languages.at(key === 'Home' ? 0 : -1))
    } else if (key === 'Escape' || key === 'Tab') {
      // Escape belongs to this menu, not the Quick start search field.
      event.stopPropagation()
      closeLanguages(true)
    }
  }
})
function dismissLanguages(event) {
  if (!languageMenu.hidden && !language.contains(event.target)) closeLanguages()
}
document.addEventListener('pointerdown', dismissLanguages)
document.addEventListener('focusin', dismissLanguages)

const $ = selector => document.querySelector(selector)
const all = selector => [...document.querySelectorAll(selector)]
const viewer = $('#viewer')
const enlarged = viewer.querySelector('img')
const hero = $('.hero-card')
const caption = $('.card-tools a')

async function showGitHubStars() {
  const count = $('#star-count')
  if (!count) return
  function render(stars) {
    count.textContent = stars < 1000 ? stars : new Intl.NumberFormat('en', {notation:'compact'}).format(stars)
    count.hidden = false
  }
  try {
    const cached = JSON.parse(localStorage.getItem('ct-site-product-stars'))
    if (cached?.stars === null && Date.now() - cached.time < 30 * 60 * 1000) return
    if (Number.isSafeInteger(cached?.stars) && cached.stars >= 0) {
      render(cached.stars)
      if (Date.now() - cached.time < 30 * 60 * 1000) return
    }
  } catch {}
  try {
    const response = await fetch('https://api.github.com/repos/WINGS-UHM/campus-tutor', {credentials:'omit', referrerPolicy:'no-referrer'})
    // While the product is private, keep its link but omit the inaccessible count.
    if (response.status === 404) {
      count.hidden = true
      count.textContent = ''
      remember('product-stars', JSON.stringify({stars:null, time:Date.now()}))
      return
    }
    if (!response.ok) return
    const {stargazers_count: stars} = await response.json()
    if (!Number.isSafeInteger(stars) || stars < 0) return
    render(stars)
    remember('product-stars', JSON.stringify({stars, time:Date.now()}))
  } catch {
    // Keep the cached count or just the repository link when GitHub is unavailable.
  }
}
showGitHubStars()

const like = $('.like-button')
if (like) {
  const endpoint = location.hostname === '127.0.0.1' || location.hostname === 'localhost'
    ? 'http://127.0.0.1:8787/likes'
    : 'https://campus-tutor-likes.wings-uhm.workers.dev/likes'
  const keyName = 'ct-site-like-id'
  const count = $('.like-count')
  const summary = $('#like-summary')
  let version = 0
  let saving = false
  let total
  let feedbackTimer

  function renderCount() {
    if (total !== undefined) {
      const display = total < 1000 ? String(total) : new Intl.NumberFormat('en', {notation:'compact'}).format(total)
      if (count.textContent !== display) {
        count.textContent = display
        remember('like-count', display)
      }
    }
    if (!count.textContent) return
    const description = (messages.totalLikes || 'Total likes') + ' ' + (total?.toLocaleString(root.lang) ?? count.textContent)
    if (summary.textContent !== description) summary.textContent = description
  }
  function feedback(error) {
    like.classList.toggle('failed', error)
    if (error) summary.textContent = $('.like-error').textContent
    like.classList.add('reacting')
    clearTimeout(feedbackTimer)
    feedbackTimer = setTimeout(() => like.classList.remove('reacting'), error ? 3000 : 1400)
  }

  async function sync(method = 'GET') {
    if (saving) return
    const write = method !== 'GET'
    const current = ++version
    if (write) {
      saving = true
      like.setAttribute('aria-busy', 'true')
    }
    try {
      let key
      try { key = localStorage.getItem(keyName) } catch {}
      if (write && !key) {
        key = crypto.randomUUID()
        localStorage.setItem(keyName, key)
      }
      const response = await fetch(endpoint, {
        method, headers:key ? {'X-Like-Key':key} : {},
        credentials:'omit', referrerPolicy:'no-referrer', signal:AbortSignal.timeout(8000)
      })
      if (!response.ok) throw new Error('Like service unavailable')
      const state = await response.json()
      if (current !== version) return
      if (!Number.isSafeInteger(state.count) || state.count < 0 || typeof state.liked !== 'boolean') {
        throw new Error('Invalid like response')
      }
      total = state.count
      like.setAttribute('aria-pressed', String(state.liked))
      renderCount()
      if (key) remember('liked', state.liked)
      if (write) feedback(false)
    } catch {
      // Don't invent a total when offline or report success for an unconfirmed write.
      if (write) feedback(true)
    } finally {
      if (write) {
        saving = false
        like.removeAttribute('aria-busy')
      }
    }
  }

  // A stationary cursor over the heart during reload isn't a new hover.
  renderCount()
  like.addEventListener('pointermove', () => like.classList.add('hoverable'), {once:true})
  like.addEventListener('click', () => sync(like.getAttribute('aria-pressed') === 'true' ? 'DELETE' : 'PUT'))
  language.addEventListener('change', renderCount)
  window.addEventListener('storage', event => {
    if (event.key === 'ct-site-liked' || event.key === keyName) sync()
  })
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync() })
  window.addEventListener('pageshow', event => { if (event.persisted) sync() })
  setInterval(() => { if (!document.hidden) sync() }, 60000)
  sync()
}

for (const link of all('a.expand')) {
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || !viewer.showModal) return
    event.preventDefault()
    const source = link.querySelector('img') || hero.querySelector('[aria-hidden=false] img')
    enlarged.src = source.currentSrc || source.src
    enlarged.alt = source.alt || messages.collage || 'Campus collage'
    viewer.showModal()
  })
}
viewer.addEventListener('click', event => {
  if (event.target === enlarged) viewer.classList.toggle('closer')
  else viewer.close()
})
viewer.addEventListener('close', () => {
  viewer.classList.remove('closer')
  enlarged.removeAttribute('src')
})

const contactPanel = $('#contact-panel')
if (contactPanel?.showModal) {
  $('.contact-slot').hidden = false
  $('#contact-fallback').hidden = true
  $('.contact-button').addEventListener('click', () => contactPanel.showModal())
  contactPanel.addEventListener('click', event => {
    if (event.target !== contactPanel) return
    const rect = contactPanel.getBoundingClientRect()
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) contactPanel.close()
  })
}

// Leave the button still while its two inner layers tilt and flip independently.
function flip(card, back) {
  card.setAttribute('aria-pressed', String(back))
  for (const face of card.querySelectorAll('.face')) {
    face.setAttribute('aria-hidden', String(face.classList.contains('front') === back))
  }
  if (card === hero) {
    caption.href = card.querySelector('[aria-hidden=false] img').src
    $('.flip-control').setAttribute('aria-pressed',String(back))
  } else if (back) {
    $('.deck .sr-only').textContent = card.querySelector('.back').innerText
  }
}
for (const card of all('.foil')) {
  flip(card, false)
  let frame, timer
  function reset() {
    cancelAnimationFrame(frame)
    card.classList.remove('lit')
    for (const name of ['--rx','--ry','--x','--y']) card.style.removeProperty(name)
  }
  function reflect(event) {
    if (reduced.matches) return
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => {
      const rect = card.getBoundingClientRect()
      const x = (event.clientX - rect.x) / rect.width
      const y = (event.clientY - rect.y) / rect.height
      card.style.setProperty('--rx', (0.5-y)*13+'deg')
      card.style.setProperty('--ry', (x-0.5)*16+'deg')
      card.style.setProperty('--x', x*100+'%')
      card.style.setProperty('--y', y*100+'%')
      card.classList.add('lit')
    })
  }
  card.addEventListener('pointermove', reflect)
  card.addEventListener('pointerdown', reflect)
  for (const event of ['pointerleave','pointercancel','blur']) card.addEventListener(event,reset)
  card.addEventListener('pointerup', e => { if (e.pointerType === 'touch') reset() })
  reduced.addEventListener('change', reset)
  card.addEventListener('click', () => {
    for (const other of all('.study[aria-pressed=true]')) {
      if (card !== hero && other !== card) flip(other, false)
    }
    flip(card,card.getAttribute('aria-pressed') !== 'true')
    clearTimeout(timer)
    card.classList.add('turning')
    timer = setTimeout(() => card.classList.remove('turning'), 860)
  })
}
$('.flip-control')?.addEventListener('click',()=>hero.click())

function selectLink(links, id) {
  for (const link of links) {
    if (link.hash === '#'+id) link.setAttribute('aria-current','location')
    else link.removeAttribute('aria-current')
  }
}
if ($('.picker')) {
  const panels = all('.screen')
  const links = all('.picker a')
  function gallery() {
    const active = panels.find(panel => '#'+panel.id === location.hash) || panels[0]
    for (const panel of panels) panel.hidden = panel !== active
    selectLink(links, active.id)
    if (location.hash !== '#top') {
      const picker = $('.picker')
      if (picker.getBoundingClientRect().top < $('header').offsetHeight) picker.scrollIntoView()
    }
  }
  gallery()
  // Update in place so moving to the next image does not scroll past the controls.
  for (const link of all('.picker a,.paging a')) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.shiftKey || event.metaKey) return
      event.preventDefault()
      if (link.hash !== location.hash) history.pushState(null,'',link.hash)
      gallery()
      if (link.closest('.paging')) {
        const which = link === link.parentElement.firstElementChild ? 'first' : 'last'
        $('.screen:not([hidden]) .paging a:'+which+'-child').focus({preventScroll:true})
      }
    })
  }
  window.addEventListener('hashchange',gallery)
}
if ($('.chapters')) {
  const chapters = all('.manual article')
  const indexChapters = () => chapters.map(chapter => chapter.textContent.toLowerCase())
  let searchable = indexChapters()
  const menuLinks = all('.chapters a')
  const search = $('.search input')
  const toggle = $('.contents')
  const toc = $('.outline div')
  const setOpen = value => toggle.setAttribute('aria-expanded',String(value))
  let active, subtitles
  $('.chapters').classList.add('ready')
  $('.manual').classList.add('ready')
  if (!/Mac|iPhone|iPad/.test(navigator.platform)) $('.search kbd').textContent='Ctrl K'

  function filter() {
    const q = search.value.trim().toLowerCase()
    menuLinks.forEach((link,index) => {
      link.hidden = !searchable[index].includes(q)
    })
    for (const group of all('.chapters details')) {
      group.hidden = !group.querySelector('a:not([hidden])')
      if (q) group.open = true
    }
    $('.empty-search').hidden = menuLinks.some(link => !link.hidden)
    if (q) setOpen(true)
  }
  function updateOutline() {
    const offset = $('header').offsetHeight+60
    const atBottom = scrollY > 0 && scrollY+innerHeight >= root.scrollHeight-2
    const current = subtitles.filter(el => el.getBoundingClientRect().top < offset).at(-1)
    const selected = subtitles.find(el => '#'+el.id === location.hash)
    const explicit = selected && selected.getBoundingClientRect().top >= offset-42
    const entry = atBottom ? (explicit ? selected : subtitles.at(-1)) : current
    selectLink(toc.querySelectorAll('a'),(entry||active).id)
  }
  function showChapter(focus=false) {
    const hash = location.hash.slice(1)
    const target = document.getElementById(hash)
    active = target?.closest('.manual article') || (hash==='top' && active) || chapters[0]
    for (const article of chapters) article.hidden = active !== article
    subtitles = [...active.querySelectorAll('h2')]
    search.value=''
    filter()
    setOpen(false)
    selectLink(menuLinks,active.id)
    $('.chapters a[aria-current]').closest('details').open = true
    toc.replaceChildren()
    for (const heading of [active,...subtitles]) {
      const link = document.createElement('a')
      link.href = '#'+heading.id
      toc.append(link)
    }
    title()
    if (target && subtitles.includes(target)) target.scrollIntoView()
    else {
      window.scrollTo(0,0)
      if (focus) active.querySelector('h1').focus({preventScroll:true})
    }
    updateOutline()
  }
  function title() {
    document.title = active.querySelector('h1').textContent.trim()+' · Campus Tutor'
    search.placeholder = messages.search || 'Search guides'
    toc.firstElementChild.textContent = messages.chapterOverview || 'Overview'
    subtitles.forEach((heading, i) => { toc.children[i+1].textContent = heading.textContent })
  }
  toggle.addEventListener('click',()=>setOpen(toggle.getAttribute('aria-expanded')!=='true'))
  search.addEventListener('input',filter)
  search.addEventListener('focus',()=>setOpen(true))
  document.addEventListener('keydown', e=>{
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase()==='k') {
      e.preventDefault()
      search.focus()
      search.select()
    } else if (e.key==='Enter' && e.target===search) {
      menuLinks.find(link=>!link.hidden)?.click()
    } else if (e.key==='Escape') {
      search.value=''
      filter()
      setOpen(false)
      search.blur()
    }
  })
  for(const link of menuLinks) link.addEventListener('click', e=>{
    if (link.hash===location.hash && !e.metaKey && !e.ctrlKey) {
      e.preventDefault()
      showChapter(true)
    }
  })
  language.addEventListener('change', () => {
    searchable = indexChapters()
    search.value = ''
    filter()
    title()
    updateOutline()
  })
  window.addEventListener('hashchange',()=>showChapter(true))
  window.addEventListener('scroll',updateOutline,{passive:true})
  window.addEventListener('resize',updateOutline)
  showChapter()
}
