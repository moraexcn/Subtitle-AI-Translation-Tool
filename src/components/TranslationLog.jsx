import React from 'react';
import './TranslationLog.css';

const TranslationLog = ({ logs, isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="translation-log-overlay" onClick={onClose}>
      <div className="translation-log-modal" onClick={(e) => e.stopPropagation()}>
        <div className="translation-log-header">
          <h3>翻译日志</h3>
          <button type="button" className="close-btn" onClick={onClose}>×</button>
        </div>
        
        <div className="translation-log-content">
          {logs.length === 0 ? (
            <div className="no-logs">暂无翻译日志</div>
          ) : (
            <div className="log-list">
              {logs.map((log, index) => (
                <div key={index} className={`log-item ${log.type}`}>
                  <div className="log-time">
                    {new Date(log.timestamp).toLocaleTimeString('zh-CN')}
                  </div>
                  <div className="log-message">
                    {log.type === 'info' && '信息 '}
                    {log.type === 'success' && '成功 '}
                    {log.type === 'error' && '错误 '}
                    {log.type === 'warning' && '警告 '}
                    {log.message}
                  </div>
                  {log.details && (
                    <div className="log-details">
                      {log.details}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
        
        <div className="translation-log-footer">
          <span>共 {logs.length} 条日志</span>
          <button type="button" className="btn btn-secondary" onClick={() => window.print()}>
            打印日志
          </button>
        </div>
      </div>
    </div>
  );
};

export default TranslationLog;