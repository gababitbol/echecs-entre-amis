import { defaultPieces } from "react-chessboard"
import { t } from "../i18n/index.js"

const CHOICES = ["q", "r", "b", "n"]

export default function PromotionPicker({ color, onPick, onCancel }) {
  return (
    <div className="board-overlay" onClick={onCancel}>
      <div className="panel promo" onClick={(e) => e.stopPropagation()}>
        <p className="panel-title">{t("promo.title")}</p>
        <div className="promo-choices">
          {CHOICES.map((p) => {
            const Piece = defaultPieces[color + p.toUpperCase()]
            return (
              <button key={p} className="promo-btn" onClick={() => onPick(p)} aria-label={p}>
                <Piece />
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
