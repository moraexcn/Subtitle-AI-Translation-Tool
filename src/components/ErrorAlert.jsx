import React from 'react';
import './ErrorAlert.css';

const ErrorAlert = ({ 
  isOpen, 
  onClose, 
  title = '错误提醒',
  message,
  type = 'error', // error, warning, info, success
  details,
  autoClose = false,
  autoCloseDelay = 5000
}) => {
  if (!isOpen) return null;

  // 自动关闭功能
  React.useEffect(() => {
    if (autoClose && isOpen) {
      const timer = setTimeout(() => {
        onClose();
      }, autoCloseDelay);
      
      return () => clearTimeout(timer);
    }
  }, [isOpen, autoClose, autoCloseDelay, onClose]);

  const getIcon = () => {
    switch (type) {
      case 'error':
        return '❌';
      case 'warning':
        return '⚠️';
      case 'info':
        return 'ℹ️';
      case 'success':
        return '✅';
      default:
        return 'ℹ️';
    }
  };

  const getBackgroundColor = () => {
    switch (type) {
      case 'error':
        return '#fee2e2';
      case 'warning':
        return '#fef3c7';
      case 'info':
        return '#dbeafe';
      case 'success':
        return '#dcfce7';
      default:
        return '#dbeafe';
    }
  };

  const getBorderColor = () => {
    switch (type) {
      case 'error':
        return '#fecaca';
      case 'warning':
        return '#fde68a';
      case 'info':
        return '#bfdbfe';
      case 'success':
        return '#bbf7d0';
      default:
        return '#bfdbfe';
    }
  };

  const getTextColor = () => {
    switch (type) {
      case 'error':
        return '#b91c1c';
      case 'warning':
        return '#92400e';
      case 'info':
        return '#1e40af';
      case 'success':
        return '#166534';
      default:
        return '#1e40af';
    }
  };

  return (
    <div className="error-alert-overlay" onClick={onClose}>
      <div 
        className="error-alert-content" 
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: getBackgroundColor(),
          border: `1px solid ${getBorderColor()}`,
          color: getTextColor()
        }}
      >
        <div className="error-alert-header">
          <div className="error-alert-icon">
            {getIcon()}
          </div>
          <h3 className="error-alert-title">{title}</h3>
          <button 
            type="button"
            className="error-alert-close" 
            onClick={onClose}
            style={{ color: getTextColor() }}
          >
            ×
          </button>
        </div>
        
        <div className="error-alert-body">
          <p className="error-alert-message">{message}</p>
          {details && (
            <div className="error-alert-details">
              <details>
                <summary>查看详情</summary>
                <pre>{details}</pre>
              </details>
            </div>
          )}
        </div>
        
        <div className="error-alert-footer">
          <button 
            type="button"
            className="error-alert-button" 
            onClick={onClose}
            style={{
              backgroundColor: getBorderColor(),
              color: getTextColor()
            }}
          >
            确定
          </button>
        </div>
      </div>
    </div>
  );
};

export default ErrorAlert;