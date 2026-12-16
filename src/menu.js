const pages = {
  how: `<h2 id="page-title">How It Works</h2>
    <p><strong>01 &nbsp; Twist</strong><br>Keep the bottle upright and twist the top of the cap to release the vitamin blend into the water.</p>
    <p><strong>02 &nbsp; Shake</strong><br>With the cap still on, give the bottle a good shake until the mix dissolves.</p>
    <p><strong>03 &nbsp; Sip</strong><br>Unscrew the cap and enjoy it cold.</p>`,
  story: `<h2 id="page-title">Our Story</h2>
    <p>ACTIVATE started with a question. What if you could mix your vitamin water the moment you wanted to drink it?</p>
    <p>Our answer is in the cap. It keeps the vitamin blend separate from the water until you twist. A quick shake brings the two together, wherever your day takes you.</p>`,
  faq: `<h2 id="page-title">FAQs</h2>
    <details><summary>Why are the vitamins in the cap?</summary><p>The cap keeps the blend dry and separate from the water until you’re ready to mix your drink.</p></details>
    <details><summary>How big is a bottle?</summary><p>Each bottle holds 16.9 fl oz (500 mL).</p></details>
    <details><summary>Which flavors can I try?</summary><p>Explore Fruit Punch, Lemon Lime, Pink Lemonade, Blue Raspberry, Citrus Burst and Orange Mango.</p></details>
    <details><summary>How do I find a local retailer?</summary><p>Choose Find a Store and enter your city or ZIP code to search nearby on Google Maps. Check with the store for availability.</p></details>`,
  contact: `<h2 id="page-title">Contact</h2>
    <p>Have a question about a flavor, a bottle, or carrying ACTIVATE in your store?</p>
    <p><a href="mailto:hello@activatedrinks.com">hello@activatedrinks.com ↗</a></p>`,
  stores: `<h2 id="page-title">Find a Store</h2>
    <p>Search Google Maps for ACTIVATE vitamin water near you. Call ahead to confirm availability.</p>
    <form><label for="location">City or ZIP code</label>
    <input id="location" name="location" autocomplete="postal-code" placeholder="Enter a city or ZIP code" required pattern=".*\\S.*">
    <button class="cta">Search Google Maps <svg><use href="#arrow"/></svg></button></form>`,
}

export function setupMenu(home) {
  const dialog = document.querySelector('dialog')
  const toggle = document.querySelector('#toggle')
  const nav = document.querySelector('nav')
  function menu(open) {
    nav.classList.toggle('open', open)
    toggle.setAttribute('aria-expanded', String(open))
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu')
    toggle.querySelector('use').setAttribute('href', open ? '#cross' : '#menu')
  }
  toggle.onclick = () => menu(!nav.classList.contains('open'))
  document.addEventListener('click', (e) => {
    if (!toggle.contains(e.target)) menu(false)
  })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') menu(false)
  })
  document.querySelectorAll('[href="#products"]').forEach((a) => {
    a.onclick = (e) => {
      e.preventDefault()
      home()
    }
  })
  document.querySelectorAll('[data-page]').forEach((button) => {
    button.onclick = () => {
      dialog.querySelector('#page').innerHTML = pages[button.dataset.page]
      dialog.showModal()
      const form = dialog.querySelector('form')
      if (form) {
        form.querySelector('input').focus()
        form.onsubmit = (e) => {
          e.preventDefault()
          const query = 'ACTIVATE vitamin water near ' + form.elements.location.value.trim()
          window.open(
            'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query),
            '_blank',
            'noopener,noreferrer',
          )
        }
      }
    }
  })
  document.querySelector('#close').onclick = () => dialog.close()
  dialog.onclick = (e) => {
    if (e.target === dialog && !dialog.matches(':hover')) dialog.close()
  }
  const url = encodeURIComponent(window.location.href)
  document.querySelector('#facebook').href += '?u=' + url
  document.querySelector('#twitter').href += '?url=' + url
}
