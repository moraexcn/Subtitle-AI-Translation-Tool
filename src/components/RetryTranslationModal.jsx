import React, { useState } from 'react'

function RetryTranslationModal({ 
  isOpen, 
  onClose, 
  onRetry, 
  untranslatedSubtitles = [],
  translationStatus = 'idle'
}) {
  if (!isOpen) return null

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h4 className="modal-title">重新翻译未翻译的字幕</h4>
          <button type="button" className="modal-close" onClick={onClose}>×</button>
        </div>
        
        <div className="modal-body">
          <div style={{ marginBottom: '16px' }}>
            <p style={{ margin: '0 0 12px 0', color: '#64748b', fontSize: '14px' }}>
              检测到 {untranslatedSubtitles.length} 条字幕未翻译或翻译失败，是否重新翻译？
            </p>
            
            <div style={{ 
              maxHeight: '200px', 
              overflow: 'auto', 
              border: '1px solid #e2e8f0', 
              borderRadius: '6px',
              padding: '12px',
              background: '#f8fafc'
            }}>
              {untranslatedSubtitles.slice(0, 10).map((subtitle, index) => (
                <div key={index} style={{ 
                  padding: '8px', 
                  marginBottom: '8px', 
                  background: 'white', 
                  borderRadius: '4px',
                  border: '1px solid #e2e8f0',
                  fontSize: '13px'
                }}>
                  <div style={{ fontWeight: '500', color: '#334155', marginBottom: '4px' }}>
                    字幕 #{subtitle.index}
                  </div>
                  <div style={{ color: '#64748b' }}>
                    {subtitle.text.length > 50 ? `${subtitle.text.substring(0, 50)}...` : subtitle.text}
                  </div>
                  {subtitle.translatedText && (
                    <div style={{ color: '#ef4444', fontSize: '12px', marginTop: '4px' }}>
                      错误: {subtitle.translatedText}
                    </div>
                  )}
                </div>
              ))}
              
              {untranslatedSubtitles.length > 10 && (
                <div style={{ textAlign: 'center', color: '#64748b', fontSize: '12px', padding: '8px' }}>
                  还有 {untranslatedSubtitles.length - 10} 条未显示...
                </div>
              )}
            </div>
          </div>
        </div>
        
        <div className="modal-footer">
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
            <button 
              type="button"
              className="btn btn-secondary" 
              onClick={onClose}
              style={{ padding: '8px 16px' }}
            >
              取消
            </button>
            <button 
              type="button"
              className="btn btn-primary" 
              onClick={onRetry}
              disabled={translationStatus === 'translating'}
              style={{ padding: '8px 16px' }}
            >
              {translationStatus === 'translating' ? (
                <>
                  <span style={{ marginRight: '8px' }}>重新翻译中</span>
                  <div className="spinner" style={{
                    width: '16px',
                    height: '16px',
                    border: '2px solid #f3f3f3',
                    borderTop: '2px solid #3498db',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite'
                  }}></div>
                </>
              ) : (
                `重新翻译 (${untranslatedSubtitles.length})`
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default RetryTranslationModal