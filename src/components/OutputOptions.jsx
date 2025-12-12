import React from 'react'

function OutputOptions({ 
  outputMode, 
  onOutputModeChange, 
  onTranslate, 
  onDownload, 
  hasSubtitles,
  translationStatus,
  currentTranslating,
  translatedCount = 0,
  totalCount = 0,
  onShowTranslationLog,
  subtitles = [],
  onShowDownloadWarning,
  translationLogs = [],
  multithreadMode = false,
  maxThreads = 3
}) {
  const isDisabled = translationStatus === 'translating'
  const outputModes = [
    {
      id: 'original_only',
      name: '仅原文',
      description: '只保留原始字幕文本'
    },
    {
      id: 'translated_only',
      name: '仅译文',
      description: '只保留翻译后的文本'
    },
    {
      id: 'bilingual_original_first',
      name: '双语（原文在上）',
      description: '原文在上，译文在下'
    },
    {
      id: 'bilingual_translated_first',
      name: '双语（译文在上）',
      description: '译文在上，原文在下'
    }
  ]

  return (
    <div>
      <div className="form-group">
        <h3 style={{ margin: 0 }}>输出选项</h3>
        
        <div className="output-options">
          {outputModes.map(mode => (
            <div
              key={mode.id}
              className={`output-option ${outputMode === mode.id ? 'selected' : ''} ${isDisabled ? 'disabled' : ''}`}
              onClick={() => {
                if (isDisabled) {
                  onShowDownloadWarning('翻译正在进行中，请等待完成后操作', 'warning', null)
                  return
                }
                onOutputModeChange(mode.id)
              }}
              style={isDisabled ? { cursor: 'not-allowed', opacity: 0.7 } : {}}
            >
              <h4>{mode.name}</h4>
              <p style={{ fontSize: '14px', color: '#374151', margin: 0 }}>
                {mode.description}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* 翻译控制按钮 */}
      <div style={{ display: 'flex', gap: '12px', marginTop: '20px' }}>
        {translationStatus === 'idle' && (
          <button 
            type="button"
            className="btn btn-primary" 
            onClick={onTranslate}
            style={{ flex: 1 }}
          >
            开始翻译
          </button>
        )}
        
        {translationStatus === 'translating' && (
          <button 
            type="button"
            className="btn btn-primary" 
            disabled
            style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <span style={{ marginRight: '8px' }}>翻译中</span>
            <div className="spinner" style={{
              width: '16px',
              height: '16px',
              border: '2px solid #f3f3f3',
              borderTop: '2px solid #3498db',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite'
            }}></div>
          </button>
        )}
        
        {translationStatus === 'completed' && (
          <button 
            type="button"
            className="btn btn-success" 
            disabled
            style={{ flex: 1 }}
          >
            翻译完成
          </button>
        )}
        
        {/* 重新翻译按钮已移至模态框 */}
        
        {/* 下载字幕按钮 - 始终显示 */}
        <button 
          type="button"
          className="btn btn-secondary" 
          onClick={() => {
            if (isDisabled) {
              onShowDownloadWarning('翻译正在进行中，请等待完成后操作', 'warning', null)
              return
            }
            
            // 首先检查是否有字幕文件
            if (!subtitles || subtitles.length === 0) {
              // 没有字幕文件，显示提示
              onShowDownloadWarning(
                '请先上传字幕文件',
                'info',
                null
              );
              return;
            }
            
            // 检查翻译状态
            const translatedSubtitles = subtitles.filter(sub => sub.translatedText);
            if (translatedSubtitles.length === 0) {
              // 没有任何翻译 - 需要确认
              onShowDownloadWarning(
                '当前没有任何翻译内容，是否继续下载原始字幕？',
                'confirm',
                () => onDownload()
              );
            } else if (translatedSubtitles.length < subtitles.length) {
              // 部分翻译 - 需要确认
              const outputTypeText = {
                'original_only': '仅原文',
                'translated_only': '仅译文',
                'bilingual_original_first': '双语（原文在上）',
                'bilingual_translated_first': '双语（译文在上）'
              }[outputMode] || '字幕';
              
              onShowDownloadWarning(
                `当前已完成 ${translatedSubtitles.length}/${subtitles.length} 条字幕翻译，是否继续下载${outputTypeText}字幕？`,
                'confirm',
                () => onDownload()
              );
            } else {
              // 全部翻译完成 - 仍然需要确认
              const outputTypeText = {
                'original_only': '仅原文',
                'translated_only': '仅译文',
                'bilingual_original_first': '双语（原文在上）',
                'bilingual_translated_first': '双语（译文在上）'
              }[outputMode] || '字幕';
              
              onShowDownloadWarning(
                `所有字幕翻译完成，是否下载${outputTypeText}字幕？`,
                'confirm',
                () => onDownload()
              );
            }
          }}
          style={{ flex: 1 }}
          disabled={isDisabled}
        >
          {isDisabled ? '翻译中...' : '下载字幕'}
        </button>
      </div>

      {/* 翻译进度和日志显示 - 始终显示 */}
      <div style={{ marginTop: '16px', padding: '16px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
          {/* 进度条 */}
          <div style={{ marginBottom: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '14px', color: '#475569', fontWeight: '500' }}>翻译进度</span>
              <span style={{ fontSize: '14px', color: '#374151' }}>
                {translatedCount} / {totalCount || 0} ({totalCount > 0 ? Math.round((translatedCount / totalCount) * 100) : 0}%)
              </span>
            </div>
            <div style={{ 
              width: '100%', 
              height: '8px', 
              background: '#e2e8f0', 
              borderRadius: '4px',
              overflow: 'hidden'
            }}>
              <div style={{ 
                width: `${totalCount > 0 ? (translatedCount / totalCount) * 100 : 0}%`, 
                height: '100%', 
                background: translationStatus === 'translating' ? '#10b981' : 
                           translationStatus === 'paused' ? '#f59e0b' : 
                           translationStatus === 'completed' ? '#3b82f6' : '#d1d5db',
                transition: 'width 0.3s ease',
                borderRadius: '4px'
              }}></div>
            </div>
          </div>

          {/* 状态显示 */}
          <div style={{ marginBottom: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <h4 style={{ margin: 0, color: '#475569', fontSize: '14px' }}>
                翻译状态: 
                <span style={{ 
                  color: translationStatus === 'translating' ? '#10b981' : 
                         translationStatus === 'paused' ? '#f59e0b' : 
                         translationStatus === 'completed' ? '#3b82f6' : '#6b7280',
                  fontWeight: '600',
                  marginLeft: '8px'
                }}>
                  {translationStatus === 'translating' ? '翻译中' : 
                   translationStatus === 'paused' ? '已停止' : 
                   translationStatus === 'completed' ? '已完成' : '等待开始'}
                </span>
              </h4>
            </div>
            
            {/* 多线程状态显示 */}
            {translationStatus === 'translating' && multithreadMode && (
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                fontSize: '13px', 
                color: '#059669',
                background: '#f0fdf4',
                padding: '4px 8px',
                borderRadius: '4px',
                border: '1px solid #bbf7d0'
              }}>
                <span style={{ fontWeight: '500', marginRight: '4px' }}>多线程模式</span>
                <span style={{ color: '#065f46' }}>({maxThreads}线程)</span>
              </div>
            )}
          </div>
          
          {/* 当前翻译内容 */}
          {currentTranslating && (
            <div style={{ 
              padding: '12px', 
              background: '#f1f5f9', 
              borderRadius: '6px',
              fontSize: '13px',
              color: '#475569',
              marginBottom: '12px',
              border: '1px solid #e2e8f0'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                <strong style={{ color: '#334155' }}>正在翻译:</strong>
                <span style={{ 
                  fontSize: '11px', 
                  color: '#64748b', 
                  background: '#e2e8f0', 
                  padding: '2px 6px', 
                  borderRadius: '3px' 
                }}>
                  序号 {currentTranslating.index}
                </span>
              </div>
              <div style={{ 
                background: 'white', 
                padding: '8px', 
                borderRadius: '4px', 
                border: '1px solid #e2e8f0',
                fontSize: '14px',
                lineHeight: '1.4',
                maxHeight: '60px',
                overflow: 'auto'
              }}>
                {currentTranslating.text}
              </div>
            </div>
          )}

          {/* 常驻翻译日志显示框 */}
          <div style={{ marginTop: '12px' }}>
            <h4 style={{ margin: '0 0 8px 0', color: '#475569', fontSize: '14px', fontWeight: '600' }}>
              翻译日志
            </h4>
            <div style={{ 
              height: '150px', 
              overflow: 'auto', 
              background: '#f8fafc', 
              border: '1px solid #e2e8f0', 
              borderRadius: '6px',
              padding: '8px',
              fontSize: '13px'
            }}>
              {translationLogs.length === 0 ? (
                <div style={{ color: '#64748b', textAlign: 'center', padding: '8px' }}>
                  暂无翻译日志
                </div>
              ) : (
                <div>
                  {translationLogs.slice(-10).reverse().map((log, index) => (
                    <div key={index} style={{ 
                      marginBottom: '8px', 
                      padding: '6px 8px'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        <span style={{ 
                          marginRight: '6px',
                          fontSize: '12px'
                        }}>
                          {log.type === 'info' && '信息'}
                          {log.type === 'success' && '成功'}
                          {log.type === 'error' && '错误'}
                          {log.type === 'warning' && '警告'}
                        </span>
                        <span style={{ 
                          color: '#374151', 
                          fontSize: '12px'
                        }}>
                          {log.message}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>



      {/* CSS动画样式 */}
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        
        .output-option.disabled {
          pointer-events: none;
          opacity: 0.6;
        }
      `}</style>
    </div>
  )
}

export default OutputOptions