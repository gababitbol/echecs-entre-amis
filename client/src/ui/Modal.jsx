import { useDialog } from "./useDialog.js"

// Fenêtre centrée. Même comportement que Sheet (Échap, fond, focus piégé).
export default function Modal({ title, children, onClose, actions }) {
  const ref = useDialog(onClose)
  return (
    <div className="ui-modal-backdrop" onClick={onClose}>
      <div ref={ref} className="ui-modal" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} onClick={(e) => e.stopPropagation()}>
        {title && <h2 className="ui-modal-title">{title}</h2>}
        <div className="ui-modal-body">{children}</div>
        {actions && <div className="ui-modal-actions">{actions}</div>}
      </div>
    </div>
  )
}
