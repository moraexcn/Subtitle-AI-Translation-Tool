import React, { useState, useMemo } from 'react'

// 简单的箭头图标组件
const ArrowIcon = ({ direction = 'left', size = 14, color = '#374151' }) => (
  <svg 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke={color} 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round"
  >
    {direction === 'left' ? (
      <polyline points="15,18 9,12 15,6" />
    ) : (
      <polyline points="9,18 15,12 9,6" />
    )}
  </svg>
);

function PreviewModal({
  show,
  onClose,
  subtitles,
  currentPage,
  onNextPage,
  onPrevPage,
  onJumpToPage,
  onUpdateSubtitle,
  onTranslateSingle,
  initialFilter = 'all',
  onTranslateAllUntranslated = null,
  onTranslationProgressUpdate = null,
  onShowAlert = null
}) {
  if (!show) return null

  const [itemsPerPage, setItemsPerPage] = useState(10)
  const [filterStatus, setFilterStatus] = useState(initialFilter) // all, translated, untranslated
  const [isTranslating, setIsTranslating] = useState(false) // 一键翻译加载状态
  const [currentTranslationProgress, setCurrentTranslationProgress] = useState(0) // 当前一键翻译进度
  
  // 根据筛选状态过滤字幕
  const filteredSubtitles = useMemo(() => {
    switch (filterStatus) {
      case 'translated':
        return subtitles.filter(sub => sub.translatedText && sub.translatedText.trim());
      case 'untranslated':
        return subtitles.filter(sub => !sub.translatedText || !sub.translatedText.trim() || (sub.translatedText && sub.translatedText.startsWith('翻译错误:')));
      default:
        return subtitles;
    }
  }, [subtitles, filterStatus]);

  const startIndex = (currentPage - 1) * itemsPerPage
  const currentSubtitles = filteredSubtitles.slice(startIndex, startIndex + itemsPerPage)
  const totalPages = Math.ceil(filteredSubtitles.length / itemsPerPage)

  return (
    <div className="modal-overlay" onClick={onClose}>
      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}
      </style>
      <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxHeight: '90vh', height: '80vh', minHeight: '500px' }}>
        <div className="modal-header">
          <h4 className="modal-title" style={{ fontSize: '16px', fontWeight: '600', margin: 0, color: '#1f2937' }}>
            字幕编辑 - 共 {subtitles.length} 条
          </h4>
          <button type="button" className="modal-close" onClick={onClose}>×</button>
        </div>
        
        <div className="modal-body" style={{ height: 'calc(100% - 60px)', display: 'flex', flexDirection: 'column' }}>
          <div className="pagination" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'nowrap', gap: '8px', padding: '12px 16px', background: '#f8fafc', borderRadius: '8px', marginBottom: '16px', overflowX: 'auto', border: '1px solid #e5e7eb', boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: '120px', flexShrink: 0 }}>
              <span style={{ fontSize: '13px', color: '#374151', fontWeight: '500', whiteSpace: 'nowrap' }}>每页显示:</span>
              <select 
                value={itemsPerPage}
                onChange={(e) => {
                  const newItemsPerPage = parseInt(e.target.value)
                  setItemsPerPage(newItemsPerPage)
                  onJumpToPage(1)
                }}
                style={{ width: '80px', padding: '5px 8px', border: '1px solid #d1d5db', borderRadius: '4px', fontSize: '13px', background: 'white' }}
              >
                <option value={10}>10条</option>
                <option value={30}>30条</option>
                <option value={50}>50条</option>
              </select>
            </div>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: '160px', flexShrink: 0 }}>
              <span style={{ fontSize: '13px', color: '#374151', fontWeight: '500', whiteSpace: 'nowrap' }}>筛选:</span>
              <select 
                value={filterStatus}
                onChange={(e) => {
                  setFilterStatus(e.target.value)
                  onJumpToPage(1)
                }}
                style={{ width: '100px', padding: '5px 8px', border: '1px solid #d1d5db', borderRadius: '4px', fontSize: '13px', background: 'white' }}
              >
                <option value="all">全部字幕</option>
                <option value="translated">已翻译</option>
                <option value="untranslated">未翻译</option>
              </select>
            </div>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: '180px', flexShrink: 0 }}>
              <button type="button" onClick={onPrevPage} disabled={currentPage === 1} style={{ padding: '5px 10px', border: '1px solid #d1d5db', borderRadius: '4px', background: 'white', fontSize: '13px', cursor: 'pointer', minWidth: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ArrowIcon direction="left" size={14} color={currentPage === 1 ? '#9ca3af' : '#374151'} />
              </button>
              <span style={{ fontSize: '13px', color: '#374151', padding: '0 6px', whiteSpace: 'nowrap' }}>
                第 {currentPage} 页 / 共 {totalPages} 页
              </span>
              <button type="button" onClick={onNextPage} disabled={currentPage === totalPages} style={{ padding: '5px 10px', border: '1px solid #d1d5db', borderRadius: '4px', background: 'white', fontSize: '13px', cursor: 'pointer', minWidth: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ArrowIcon direction="right" size={14} color={currentPage === totalPages ? '#9ca3af' : '#374151'} />
              </button>
            </div>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: '140px', flexShrink: 0 }}>
              <input 
                type="number" 
                min="1" 
                max={totalPages}
                placeholder="页码"
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    onJumpToPage(parseInt(e.target.value))
                  }
                }}
                style={{ width: '60px', padding: '5px 6px', border: '1px solid #d1d5db', borderRadius: '4px', fontSize: '13px', textAlign: 'center' }}
              />
              <button onClick={() => {
                const input = document.querySelector('input[type="number"]')
                onJumpToPage(parseInt(input.value))
              }} style={{ padding: '5px 10px', border: '1px solid #d1d5db', borderRadius: '4px', background: 'white', fontSize: '13px', cursor: 'pointer', minWidth: '50px' }}>
                跳转
              </button>
            </div>

            {/* 一键翻译按钮 - 只在筛选未翻译字幕时显示 */}
            {onTranslateAllUntranslated && filterStatus === 'untranslated' && filteredSubtitles.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: '160px', flexShrink: 0 }}>
                <button 
                  type="button" 
                  disabled={isTranslating}
                  onClick={async () => {
                    // 检查是否有可用的API密钥
                    const hasApiKey = () => {
                      try {
                        // 检查单密钥模式
                        if (localStorage.getItem('apiKey')) {
                          return true
                        }
                        // 检查多密钥模式
                        const savedKeys = localStorage.getItem('apiKeys')
                        if (savedKeys) {
                          const keys = JSON.parse(savedKeys)
                          return keys.length > 0
                        }
                        return false
                      } catch (error) {
                        console.error('API密钥检查失败:', error);
                        return false;
                      }
                    }
                    
                    if (!hasApiKey()) {
                      // 使用项目统一的弹窗样式
                      if (typeof onShowAlert === 'function') {
                        onShowAlert('请先配置API密钥！请在左侧配置面板中设置API密钥后再进行翻译。', 'error')
                      } else {
                        // 备用方案，如果onShowAlert不可用
                        alert('请先配置API密钥！请在左侧配置面板中设置API密钥后再进行翻译。')
                      }
                      return
                    }
                    
                    setIsTranslating(true)
                    setCurrentTranslationProgress(0)
                    try {
                      await onTranslateAllUntranslated()
                    } finally {
                      setIsTranslating(false)
                      setCurrentTranslationProgress(0)
                    }
                  }}
                  style={{ 
                    padding: '5px 10px', 
                    border: '1px solid #3b82f6', 
                    borderRadius: '4px', 
                    background: '#3b82f6', 
                    color: 'white', 
                    fontSize: '13px', 
                    cursor: isTranslating ? 'not-allowed' : 'pointer',
                    fontWeight: '500',
                    minWidth: '120px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    flexShrink: 0,
                    opacity: isTranslating ? 0.7 : 1
                  }}
                >
                  {isTranslating && (
                    <span className="spinner" style={{
                      width: '12px',
                      height: '12px',
                      border: '2px solid rgba(255, 255, 255, 0.3)',
                      borderTop: '2px solid white',
                      borderRadius: '50%',
                      animation: 'spin 1s linear infinite'
                    }}></span>
                  )}
                  <span style={{ whiteSpace: 'nowrap' }}>
                    {isTranslating ? '翻译中' : `一键翻译 (${filteredSubtitles.length})`}
                  </span>
                </button>
              </div>
            )}
          </div>

          <div className="modal-preview-content" style={{ flex: 1, overflowY: 'auto', maxHeight: 'calc(100% - 80px)' }}>
            {currentSubtitles.length === 0 ? (
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                height: '100%', 
                color: '#64748b', 
                fontSize: '14px',
                textAlign: 'center',
                padding: '40px'
              }}>
                <div>
                  <div style={{ fontSize: '48px', marginBottom: '16px', opacity: 0.5 }}>📄</div>
                  <p style={{ margin: '0 0 8px 0', fontSize: '16px', fontWeight: '500' }}>暂无字幕内容</p>
                  <p style={{ margin: 0, fontSize: '14px', opacity: 0.8 }}>
                    {subtitles.length === 0 ? '请先上传SRT字幕文件' : '当前筛选条件下没有匹配的字幕'}
                  </p>
                </div>
              </div>
            ) : (
              currentSubtitles.map((subtitle, index) => (
              <div key={startIndex + index} className="subtitle-item-modal">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>
                    #{subtitle.index} • {subtitle.timecode}
                  </div>
                  <button 
                    className="btn btn-primary" 
                    onClick={() => {
                      // 找到当前字幕在原始数组中的正确索引
                      const originalIndex = subtitles.findIndex(sub => 
                        sub.index === subtitle.index && 
                        sub.timecode === subtitle.timecode &&
                        sub.text === subtitle.text
                      )
                      if (originalIndex !== -1) {
                        onTranslateSingle(originalIndex)
                      }
                    }}
                    style={{ padding: '4px 8px', fontSize: '11px', height: '24px', borderRadius: '4px' }}
                  >
                    单独翻译
                  </button>
                </div>
                
                <div className="editor-row">
                  <div className="editor-column">
                    <label className="editor-label">原文</label>
                    <textarea 
                      className="editor-textarea"
                      value={subtitle.text}
                      onChange={(e) => {
                        const originalIndex = subtitles.findIndex(sub => 
                          sub.index === subtitle.index && 
                          sub.timecode === subtitle.timecode &&
                          sub.text === subtitle.text
                        )
                        if (originalIndex !== -1) {
                          onUpdateSubtitle(originalIndex, 'text', e.target.value)
                        }
                      }}
                      placeholder="输入原文"
                    />
                  </div>
                  
                  <div className="editor-column">
                    <label className="editor-label">译文</label>
                    <textarea 
                      className="editor-textarea"
                      value={subtitle.translatedText || ''}
                      onChange={(e) => {
                        const originalIndex = subtitles.findIndex(sub => 
                          sub.index === subtitle.index && 
                          sub.timecode === subtitle.timecode &&
                          sub.text === subtitle.text
                        )
                        if (originalIndex !== -1) {
                          onUpdateSubtitle(originalIndex, 'translatedText', e.target.value)
                        }
                      }}
                      placeholder="输入译文"
                    />
                  </div>
                </div>
              </div>
            ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default PreviewModal