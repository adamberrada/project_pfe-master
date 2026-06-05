"use client"

import { useState } from "react"

interface StarRatingProps {
  rating: number
  onRate?: (rating: number) => void
  readOnly?: boolean
}

export function StarRating({ rating, onRate, readOnly = false }: StarRatingProps) {
  const [hover, setHover] = useState(0)

  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readOnly}
          className={`text-2xl transition-colors ${
            star <= (hover || rating) ? "text-yellow-400" : "text-gray-300"
          } ${readOnly ? "cursor-default" : "cursor-pointer hover:scale-110"}`}
          onClick={() => onRate?.(star)}
          onMouseEnter={() => !readOnly && setHover(star)}
          onMouseLeave={() => !readOnly && setHover(0)}
        >
          ★
        </button>
      ))}
    </div>
  )
}
