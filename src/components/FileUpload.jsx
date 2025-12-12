import React, { useRef } from 'react'

function FileUpload({ onFileUpload, onShowAlert, translationStatus }) {
  const fileInputRef = useRef(null)

  const isDisabled = translationStatus === 'translating'

  const handleFileSelect = async (event) => {
    const file = event.target.files[0]
    if (!file) return

    if (!file.name.endsWith('.srt')) {
      onShowAlert('请选择SRT格式的文件', 'error')
      return
    }

    try {
      const content = await readFileContent(file)
      const subtitles = parseSRT(content)
      onFileUpload(subtitles)
      onShowAlert('文件解析成功', 'success')
    } catch (error) {
      console.error('文件解析失败:', error);
      onShowAlert(`文件解析失败: ${error.message || '未知错误'}`, 'error');
    }
  }

  const readFileContent = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = (e) => resolve(e.target.result)
      reader.onerror = (e) => reject(new Error('文件读取失败'))
      reader.readAsText(file, 'utf-8')
    })
  }

  const parseSRT = (content) => {
    const blocks = content.split('\n\n').filter(block => block.trim())
    return blocks.map((block, index) => {
      const lines = block.split('\n')
      const subtitleIndex = parseInt(lines[0]) || index + 1
      const timecode = lines[1] || ''
      const text = lines.slice(2).join('\n').trim()
      return { 
        index: subtitleIndex, 
        timecode, 
        text,
        translatedText: '' 
      }
    })
  }

  const handleDrop = (event) => {
    event.preventDefault()
    const files = event.dataTransfer.files
    if (files.length > 0) {
      fileInputRef.current.files = files
      handleFileSelect({ target: { files } })
    }
  }

  const handleDragOver = (event) => {
    event.preventDefault()
  }

  const handleUploadClick = () => {
    if (isDisabled) {
      onShowAlert('翻译正在进行中，请等待完成后操作', 'warning')
      return
    }
    fileInputRef.current?.click()
  }

  return (
    <div className="form-group">
      <label>上传SRT字幕文件</label>
      <div 
        style={{
          border: `2px dashed ${isDisabled ? '#94a3b8' : '#3b82f6'}`,
          borderRadius: '8px',
          padding: '40px',
          textAlign: 'center',
          cursor: isDisabled ? 'not-allowed' : 'pointer',
          background: isDisabled ? '#f1f5f9' : '#f0f9ff',
          opacity: isDisabled ? 0.7 : 1
        }}
        onDrop={isDisabled ? undefined : handleDrop}
        onDragOver={isDisabled ? undefined : handleDragOver}
        onClick={handleUploadClick}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".srt"
          onChange={handleFileSelect}
          style={{ display: 'none' }}
        />
        <div>
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" style={{ margin: '0 auto 16px' }}>
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="#3b82f6" strokeWidth="2"/>
            <polyline points="14,2 14,8 20,8" stroke="#3b82f6" strokeWidth="2"/>
            <line x1="12" y1="18" x2="12" y2="12" stroke="#3b82f6" strokeWidth="2"/>
            <line x1="9" y1="15" x2="15" y2="15" stroke="#3b82f6" strokeWidth="2"/>
          </svg>
          <p style={{ color: '#3b82f6', fontWeight: '500' }}>点击选择文件或拖拽到此处</p>
          <p style={{ color: '#64748b', fontSize: '14px', marginTop: '8px' }}>支持SRT格式字幕文件</p>
        </div>
      </div>
    </div>
  )
}

export default FileUpload