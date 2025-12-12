import React, { useState } from 'react'

function CostWarningModal({ isOpen, onClose, onDontShowAgain }) {
  const [dontShowAgain, setDontShowAgain] = useState(false)

  const handleClose = () => {
    if (dontShowAgain) {
      onDontShowAgain()
    }
    onClose()
  }

  if (!isOpen) return null

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    }}>
      <div style={{
        background: 'white',
        borderRadius: '12px',
        padding: '24px',
        maxWidth: '500px',
        width: '90%',
        maxHeight: '80vh',
        overflow: 'auto',
        boxShadow: '0 10px 25px rgba(0, 0, 0, 0.2)'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          marginBottom: '16px'
        }}>
          <div style={{
            width: '24px',
            height: '24px',
            borderRadius: '50%',
            background: '#f59e0b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: '12px',
            flexShrink: 0
          }}>
            <span style={{ color: 'white', fontWeight: 'bold', fontSize: '14px' }}>!</span>
          </div>
          <h3 style={{ margin: 0, color: '#1f2937', fontSize: '18px', fontWeight: '600' }}>
            费用风险声明
          </h3>
        </div>

        <div style={{ color: '#4b5563', lineHeight: '1.6', marginBottom: '20px' }}>
          <p style={{ margin: '0 0 12px 0' }}>
            请注意，使用本字幕翻译工具服务将消耗大量token，具体风险如下：
          </p>

          <div style={{ marginBottom: '12px' }}>
            <strong style={{ color: '#1f2937' }}>按量付费（预付费）</strong>
            <span style={{ color: '#ef4444' }}>  </span>
            若账户余额不足，服务会立即中止且未用完的额度不保留，需手动充值恢复；
          </div>

          <div style={{ marginBottom: '12px' }}>
            <strong style={{ color: '#1f2937' }}>后付费模式</strong>
            <span style={{ color: '#ef4444' }}>  </span>
            未设置额度上限时，超额消耗会生成欠费账单，逾期未缴将冻结API权限并影响使用，严重可能造成法律风险；
          </div>

          <div style={{ marginBottom: '16px' }}>
            <strong style={{ color: '#1f2937' }}>第三方API代调用</strong>
            <span style={{ color: '#ef4444' }}>  </span>
            费用由第三方服务商独立计费，超额消耗可能导致额外扣款或合约纠纷，需自行与其协商责任归属。
          </div>

          <p style={{ margin: '0 0 12px 0', color: '#ef4444', fontWeight: '500' }}>
            系统不会为任何计费模式自动垫付或追溯退款，你需主动监控用量并承担所有关联风险。
          </p>

          <p style={{ margin: 0, fontSize: '12px', color: '#6b7280' }}>
            （注：消耗速率受请求复杂度、文本长度及并发量影响，最终费用以服务商账单为准。）
          </p>
        </div>

        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
              style={{ marginRight: '8px' }}
            />
            <span style={{ color: '#4b5563', fontSize: '14px' }}>不再显示此提示</span>
          </label>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
          <button
            type="button"
            onClick={handleClose}
            style={{
              padding: '8px 16px',
              background: '#3b82f6',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: '500',
              fontSize: '14px'
            }}
          >
            我已知晓
          </button>
        </div>
      </div>
    </div>
  )
}

export default CostWarningModal