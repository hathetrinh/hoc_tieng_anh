const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')

async function test() {
  const browser = await chromium.launch({channel:'chrome'})
  try {
    const page = await browser.newPage({viewport:{width:360,height:800}})
    page.setDefaultTimeout(3000)
    await page.evaluate(() => {
      speechSynthesis.speak = u => { window.lastSpeech = u }
      speechSynthesis.cancel = () => {}
    })
    await page.setContent(fs.readFileSync('src/tutor/index.html','utf8')
      .replaceAll('{{QUESTION}}','What did you do yesterday?').replace('{{MODEL}}','Qwen'))
    await page.evaluate(() => {
      window.fetch = async url => Response.json(url === '/dictionary'
        ? {word:'went',source:'local',senses:[{example:'I went home.',synonyms:[],antonyms:[]}]}
        : {original:'I go.',correction:'I went.',edits:[{original:[2,4],correction:[2,6]}]})
    })
    await page.fill('#sentence','I go.')
    await page.click('#check')
    await page.click('.good mark .word')
    await page.click('.sample button')
    assert.equal(await page.evaluate(()=>lastSpeech.text),'I went home.')
    await page.click('#closeBook')
    await page.locator('.good').getByText('Luyện đọc',{exact:true}).click()
    assert.equal(await page.inputValue('#passage'),'I went.')
    await page.selectOption('#speed','0.7')
    await page.selectOption('#accent','en-GB')
    await page.click('#play')
    assert.equal(await page.evaluate(()=>lastSpeech.lang),'en-GB')
    assert.ok(await page.evaluate(()=>Math.abs(lastSpeech.rate - .7)<.001))
    await page.click('#play')
    assert.match(await page.textContent('#play'),/Nghe/)
    await page.fill('#passage',' ')
    await page.click('#play')
    assert.match(await page.textContent('#reader [role=status]'),/Nhập/)
    await page.click('#grammar')
    assert.equal(await page.inputValue('#sentence'),'I go.')
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  } finally {
    await browser.close()
  }
}
test().catch(error => { console.error(error); process.exitCode = 1 })
