// ==UserScript==
// @name         ntfy
// @description  Automatically encrypt (sent) and decrypt (received) messages with a shared secret.
// @version      1.0.0
// @match        https://ntfy.sh/*
// @match        https://warren-bank-ntfy.onrender.com/*
// @icon         https://github.com/binwiederhier/ntfy/raw/v2.20.1/web/public/static/images/ntfy.png
// @require      https://cdn.jsdelivr.net/npm/fernet@0.3.3/fernetBrowser.js
// @run-at       document-end
// @grant        unsafeWindow
// @grant        GM_getValue
// @grant        GM_setValue
// @homepage     https://github.com/warren-bank/crx-ntfy/tree/userscript/es6
// @supportURL   https://github.com/warren-bank/crx-ntfy/issues
// @downloadURL  https://github.com/warren-bank/crx-ntfy/raw/userscript/es6/userscript/ntfy.user.js
// @updateURL    https://github.com/warren-bank/crx-ntfy/raw/userscript/es6/userscript/ntfy.user.js
// @namespace    warren-bank
// @author       Warren Bank
// @copyright    Warren Bank
// ==/UserScript==

// ----------------------------------------------------------------------------- user options

const user_options = {
  i18n_language: 'en',
  shared_secret: {
    default: '',
    per_topic: {
      "example-topic": ''
    }
  }
}

// ----------------------------------------------------------------------------- constants

const constants = {
  dom_ready_timer: null,
  shared_secret: null,
  encryption_prefix: '[encrypted]:'
}

const cssSelectors = {
  form: {
    button_send:        'div#root > div.MuiBox-root > div.MuiPaper-root > div.MuiTextField-root + button.MuiIconButton-root',
    text_field_message: 'div#root > div.MuiBox-root > div.MuiPaper-root > div.MuiTextField-root > div.MuiInput-root > input.MuiInput-input[type="text"]'
  },
  dialog: {
    button_send:        'div.MuiDialog-root > div.MuiDialog-container > div.MuiPaper-root > div.MuiBox-root > div.MuiDialogActions-root > button.MuiButton-root:last-child',
    text_field_title:   'div.MuiDialog-root > div.MuiDialog-container > div.MuiPaper-root > div.MuiDialogContent-root > div.MuiTextField-root:first-child > div.MuiInput-root > input.MuiInput-input[type="text"]',
    text_field_message: 'div.MuiDialog-root > div.MuiDialog-container > div.MuiPaper-root > div.MuiDialogContent-root > div.MuiTextField-root:first-child + div.MuiTextField-root > div.MuiInput-root > textarea.MuiInput-input'
  },
  messages: {
    not_encrypted: 'not-encrypted',
    not_processed: '',
    container:     'div.MuiCardContent-root',
    title:         ':scope > div[role="rowheader"]',
    message:       ':scope > p.MuiTypography-root:last-child'
  }
}

cssSelectors.messages.not_processed = `${cssSelectors.messages.container}:not(.${cssSelectors.messages.not_encrypted})`

const i18nStrings = {
  en: {
    prompt_passphrase_value: 'Passphrase for encryption shared secret:',
    prompt_passphrase_store: 'Re-enter this passphrase to save it, and always reuse it for this topic:'
  }
}

// ----------------------------------------------------------------------------- common

const _getElement = (what, key) => unsafeWindow.document.querySelector(cssSelectors[what][key])

const _getString = (key) => {
  const strings = i18nStrings[user_options.i18n_language] || i18nStrings['en']
  return strings[key]
}

const cancelEvent = (event) => {
  event.stopPropagation()
  event.stopImmediatePropagation()
  event.preventDefault()
}

const sha256 = async (txt) => {
  const textBuffer = new TextEncoder().encode(txt)
  const hashBuffer = await unsafeWindow.crypto.subtle.digest('SHA-256', textBuffer)
  const hashBytes = new Uint8Array(hashBuffer)
  const b64options = {alphabet: 'base64url', omitPadding: false}

  return hashBytes.toBase64
    ? hashBytes.toBase64(b64options)
    : toBase64(hashBytes, b64options)
}

const toBase64 = (bytes, options) => {
  let base64 = btoa(bytes.reduce((data, byte) => data + String.fromCharCode(byte), ''))
  if (options.alphabet === 'base64url')
    base64 = base64.replaceAll('+', '-').replaceAll('/', '_')
  if (options.omitPadding)
    base64 = base64.replace(/=+$/, '')
  return base64
}

const encrypt = (txt) => {
  const token = new fernet.Token({secret: constants.shared_secret})
  return constants.encryption_prefix + token.encode(txt)
}

const decrypt = (value) => {
  if (!value.startsWith(constants.encryption_prefix)) return value
  value = value.substring(constants.encryption_prefix.length, value.length)

  const token = new fernet.Token({secret: constants.shared_secret, ttl: 0, token: value})
  return token.decode()
}

// ----------------------------------------------------------------------------- encryption

const init_encryption = () => {
  init_encryption_form()
  init_encryption_dialog()
}

const init_encryption_form = () => {
  const getElement = _getElement.bind(null, 'form')

  // https://github.com/binwiederhier/ntfy/blob/v2.20.1/web/src/components/App.jsx#L129
  // https://github.com/binwiederhier/ntfy/blob/v2.20.1/web/src/components/Messaging.jsx#L124
  getElement('button_send').addEventListener('click', function(event) {
    let el, setter

    el = getElement('text_field_message')
    let textValue_message = el?.value

    if (!textValue_message) {
      cancelEvent(event)
      return
    }

    textValue_message = encrypt(textValue_message)

    setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
    el = getElement('text_field_message')
    setter.call(el, textValue_message)
    // https://github.com/binwiederhier/ntfy/blob/v2.20.1/web/src/components/Messaging.jsx#L115
    el.dispatchEvent(new Event('change', {bubbles: true}))
  }, true)

  // https://github.com/binwiederhier/ntfy/blob/v2.20.1/web/src/components/App.jsx#L129
  // https://github.com/binwiederhier/ntfy/blob/v2.20.1/web/src/components/Messaging.jsx#L116
  getElement('text_field_message').addEventListener('keypress', function(event) {
    if (event.key === 'Enter') {
      cancelEvent(event)
      getElement('button_send').dispatchEvent(new Event('click', {bubbles: true}))
    }
  }, true)
}

const init_encryption_dialog = () => {
  // https://github.com/binwiederhier/ntfy/blob/v2.20.1/web/src/components/App.jsx#L129
  // https://github.com/binwiederhier/ntfy/blob/v2.20.1/web/src/components/Messaging.jsx#L51
  // https://github.com/binwiederhier/ntfy/blob/v2.20.1/web/src/components/PublishDialog.jsx#L744
  // https://github.com/binwiederhier/ntfy/blob/v2.20.1/web/src/components/PublishDialog.jsx#L120
  unsafeWindow.document.addEventListener('click', function(event) {
    const getElement = _getElement.bind(null, 'dialog')
    let el, setter

    el = getElement('button_send')
    if (!el || (el !== event.target)) return

    el = getElement('text_field_title')
    let textValue_title = el?.value

    el = getElement('text_field_message')
    let textValue_message = el?.value

    if (!textValue_title || !textValue_message) {
      cancelEvent(event)
      return
    }

    textValue_title   = encrypt(textValue_title)
    textValue_message = encrypt(textValue_message)

    setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
    el     = getElement('text_field_title')
    setter.call(el, textValue_title)
    // https://github.com/binwiederhier/ntfy/blob/v2.20.1/web/src/components/PublishDialog.jsx#L348
    el.dispatchEvent(new Event('change', {bubbles: true}))

    setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set
    el     = getElement('text_field_message')
    setter.call(el, textValue_message)
    //   // https://github.com/binwiederhier/ntfy/blob/v2.20.1/web/src/components/PublishDialog.jsx#L362
    el.dispatchEvent(new Event('change', {bubbles: true}))
  }, true)
}

// ----------------------------------------------------------------------------- decryption

const init_decryption = () => {
  setInterval(function(){
    const message_containers = unsafeWindow.document.querySelectorAll(cssSelectors.messages.not_processed)
    for (const container of message_containers) {
      const el_title   = container.querySelector(cssSelectors.messages.title)
      const el_message = container.querySelector(cssSelectors.messages.message)

      let txt_title    = el_title?.textContent
      let txt_message  = el_message?.textContent

      if (txt_title) {
        txt_title = decrypt(txt_title)
        el_title.textContent = txt_title
      }

      if (txt_message) {
        txt_message = decrypt(txt_message)
        el_message.textContent = txt_message
      }

      container.classList.add(cssSelectors.messages.not_encrypted)
    }
  }, 1000)
}

// ----------------------------------------------------------------------------- bootstrap

const dom_ready_test = () => {
  const is_ready = _getElement('form', 'button_send') && _getElement('form', 'text_field_message')

  if (is_ready) {
    clearInterval(constants.dom_ready_timer)
    constants.dom_ready_timer = null
    init()
  }
}

const init = async () => {
  let path = unsafeWindow.location.pathname
  if (!path || (path === '/')) return

  path = path.substring(1, path.length)
  const topic = decodeURIComponent(path)

  let secret
  if (!secret) {
    // read from: user_options
    secret = user_options.shared_secret.per_topic[topic] || user_options.shared_secret.default
  }
  if (!secret) {
    // read from: persistent storage
    secret = GM_getValue(topic, '')
  }
  if (!secret) {
    // show prompt to user
    secret = unsafeWindow.prompt(_getString('prompt_passphrase_value'))

    if (secret) {
      const confirm_secret = unsafeWindow.prompt(_getString('prompt_passphrase_store'))

      if (secret === confirm_secret) {
        GM_setValue(topic, secret)
      }
    }
  }
  if (!secret) return

  // requirement: valid secrets must be 256 bits (32 bytes) encoded in url-safe base64
  secret = await sha256(secret)

  constants.shared_secret = new fernet.Secret(secret)

  init_encryption()
  init_decryption()
}

constants.dom_ready_timer = setInterval(dom_ready_test, 250)
