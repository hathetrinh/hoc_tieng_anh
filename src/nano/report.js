// "Nano chấm sai?": a note about one check that the learner copies and sends themselves.
// Nothing is stored or sent by the page.
const reportResults = {
  correct: 'Không thấy lỗi',
  time: 'Sai mốc thời gian',
  unrelated: 'Chưa trả lời câu hỏi',
  unsure: 'Chưa chắc',
}
let reportText = ''
offerReport = (response) => {
  if (tutor !== askNano) return
  const { kind, answer } = response
  if (kind !== 'repair' && !Object.hasOwn(reportResults, kind)) return
  const said = field.value.trim()
  const fixed = answer && answer !== said ? answer : ''
  const text = [
    'Câu hỏi: ' + nanoQuestion.question,
    'Câu của tôi: ' + said,
    'Nano: ' + [reportResults[kind], fixed].filter(Boolean).join(' · '),
    'Theo tôi phải là: ',
  ].join('\n')
  const row = add(result, 'div', '', 'choices')
  action(row, 'Nano chấm sai?', () => {
    reportText = text
    openExtra('report')
  })
}
reportNano = (stage) => {
  add(
    stage,
    'p',
    'Bạn có thể sửa ghi chú, bỏ tên riêng, rồi chép và gửi cho người phụ trách Daylish. Trang không tự gửi hay lưu ghi chú này.',
  )
  const label = add(stage, 'label', 'Ghi chú')
  const note = add(label, 'textarea', '', 'report')
  note.rows = 7
  note.spellcheck = false
  note.value = reportText
  const status = document.createElement('p')
  status.setAttribute('role', 'status')
  action(
    stage,
    'Chép ghi chú',
    async () => {
      try {
        await navigator.clipboard.writeText(note.value)
        status.textContent = '✓ Đã chép. Dán vào tin nhắn để gửi.'
      } catch {
        note.focus()
        note.select()
        status.textContent = 'Chưa chép được. Ghi chú đã được chọn, bạn hãy chép bằng tay.'
      }
    },
    'primary',
  )
  stage.append(status)
}
