import React, { useState } from 'react'

function SubtitlePreview({ subtitles, onOpenPreview, translationStatus }) {
  const [showAll, setShowAll] = useState(false)
  const displaySubtitles = showAll ? subtitles : subtitles.slice(0, 20)

  if (subtitles.length === 0) {
    return (
      <div className="form-group">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h3 style={{ margin: 0 }}>字幕预览</h3>
          <button 
            type="button"
            onClick={onOpenPreview}
            style={{ 
              padding: '6px 12px', 
              fontSize: '13px',
              height: '32px',
              border: '1px solid #d1d5db',
              background: 'transparent',
              color: '#6b7280',
              borderRadius: '6px',
              fontWeight: '500',
              transition: 'all 0.2s ease',
              display: 'flex',
              alignItems: 'center',
              cursor: 'pointer'
            }}
            onMouseOver={(e) => {
              e.target.style.borderColor = '#3b82f6';
              e.target.style.color = '#3b82f6';
            }}
            onMouseOut={(e) => {
              e.target.style.borderColor = '#d1d5db';
              e.target.style.color = '#6b7280';
            }}
          >
            编辑
          </button>
        </div>
        <div className="subtitle-preview" style={{ 
          textAlign: 'center', 
          padding: '40px', 
          minHeight: '300px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center'
        }}>
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" style={{ opacity: 0.5, marginBottom: '16px' }}>
            <rect x="3" y="3" width="18" height="18" rx="2" stroke="#64748b" strokeWidth="2"/>
            <line x1="8" y1="8" x2="16" y2="8" stroke="#64748b" strokeWidth="2"/>
            <line x1="8" y1="12" x2="16" y2="12" stroke="#64748b" strokeWidth="2"/>
            <line x1="8" y1="16" x2="13" y2="16" stroke="#64748b" strokeWidth="2"/>
          </svg>
          <p style={{ color: '#64748b' }}>请上传SRT文件查看字幕内容</p>
        </div>
      </div>
    )
  }

  return (
    <div className="form-group">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <h3 style={{ margin: 0 }}>字幕预览 ({subtitles.length} 条)</h3>
        <button 
          type="button"
          onClick={onOpenPreview}
          style={{ 
            padding: '6px 12px', 
            fontSize: '13px',
            height: '32px',
            border: '1px solid #d1d5db',
            background: 'transparent',
            color: '#6b7280',
            borderRadius: '6px',
            fontWeight: '500',
            transition: 'all 0.2s ease',
            display: 'flex',
            alignItems: 'center',
            cursor: 'pointer'
          }}
          onMouseOver={(e) => {
            e.target.style.borderColor = '#3b82f6';
            e.target.style.color = '#3b82f6';
          }}
          onMouseOut={(e) => {
            e.target.style.borderColor = '#d1d5db';
            e.target.style.color = '#6b7280';
          }}
        >
          编辑
        </button>
      </div>
      <div className="subtitle-preview">
        {displaySubtitles.map((subtitle, index) => (
          <div key={index} className="subtitle-item">
            <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>
              #{subtitle.index} • {subtitle.timecode}
            </div>
            <div style={{ marginBottom: '8px', color: '#1e293b' }}>
              {subtitle.text}
            </div>
            {subtitle.translatedText && (
              <div style={{ color: '#059669', borderLeft: '3px solid #10b981', paddingLeft: '8px' }}>
                {subtitle.translatedText}
              </div>
            )}
          </div>
        ))}
        {!showAll && subtitles.length > 20 && (
          <div style={{ textAlign: 'center', padding: '12px' }}>
            <button 
              className="btn btn-primary" 
              onClick={() => setShowAll(true)}
              style={{ padding: '8px 16px', fontSize: '14px' }}
            >
              加载更多 ({subtitles.length - 20} 条)
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default SubtitlePreview