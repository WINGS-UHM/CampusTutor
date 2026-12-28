const root = document.documentElement
const theme = document.querySelector('#theme')
const language = document.querySelector('.language')
const languageTrigger = document.querySelector('#language-trigger')
const languageMenu = document.querySelector('#language-menu')
const languages = [...languageMenu.querySelectorAll('[role="menuitemradio"]')]
const translatedLabels = document.querySelectorAll('[data-zh]')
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
  document.querySelector('[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--paper').trim()
}

function setLanguage(lang) {
  root.lang = lang
  for (const option of languages) option.setAttribute('aria-checked', String(option.lang === lang))
  for (const element of translatedLabels) {
    element.dataset.en ??= element.getAttribute('aria-label')
    element.setAttribute('aria-label', element.dataset[lang])
  }
  document.querySelectorAll('img[data-alt]').forEach(image => {
    image.dataset.original ??= image.alt
    image.alt = lang === 'zh' ? image.dataset.alt : image.dataset.original
  })
  labelTheme()
  language.dispatchEvent(new Event('change'))
}

theme.hidden = language.hidden = false
setLanguage(languages.some(option => option.lang === root.lang) ? root.lang : 'en')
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
    if (option.lang !== root.lang) {
      setLanguage(option.lang)
      remember('lang', root.lang)
    }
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
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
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
    const cached = JSON.parse(localStorage.getItem('ct-site-stars'))
    if (Number.isSafeInteger(cached?.stars) && cached.stars >= 0) {
      render(cached.stars)
      if (Date.now() - cached.time < 30 * 60 * 1000) return
    }
  } catch {}
  try {
    const response = await fetch('https://api.github.com/repos/WINGS-UHM/CampusTutor', {referrerPolicy:'no-referrer'})
    if (!response.ok) return
    const {stargazers_count: stars} = await response.json()
    if (!Number.isSafeInteger(stars) || stars < 0) return
    render(stars)
    remember('stars', JSON.stringify({stars, time:Date.now()}))
  } catch {
    // Keep the cached count or just the repository link when GitHub is unavailable.
  }
}
showGitHubStars()

const like = $('.like-button')
if (like) {
  let feedbackTimer
  try {
    like.setAttribute('aria-pressed', String(localStorage.getItem('ct-site-liked') === 'true'))
  } catch {}
  like.hidden = false
  like.addEventListener('click', () => {
    const liked = like.getAttribute('aria-pressed') !== 'true'
    like.setAttribute('aria-pressed', String(liked))
    remember('liked', liked)
    like.classList.add('reacting')
    clearTimeout(feedbackTimer)
    feedbackTimer = setTimeout(() => like.classList.remove('reacting'), 1400)
  })
}

for (const link of all('a.expand')) {
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || !viewer.showModal) return
    event.preventDefault()
    const source = link.querySelector('img') || hero.querySelector('[aria-hidden=false] img')
    enlarged.src = source.currentSrc || source.src
    enlarged.alt = source.alt || (root.lang === 'zh' ? '校园拼贴画' : 'Campus collage')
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
  const searchable = chapters.map(chapter => [...chapter.querySelectorAll('h1,h2,p,li')].map(el => el.textContent).join(' ').toLowerCase())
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
      link.innerHTML = heading===active ? '<span lang="en">Overview</span><span lang="zh">概览</span>' : heading.innerHTML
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
    document.title = active.querySelector('h1').innerText.trim()+' · Campus Tutor'
    search.placeholder = root.lang==='zh'?'搜索指南':'Search guides'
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
  language.addEventListener('change',title)
  window.addEventListener('hashchange',()=>showChapter(true))
  window.addEventListener('scroll',updateOutline,{passive:true})
  window.addEventListener('resize',updateOutline)
  showChapter()
}
