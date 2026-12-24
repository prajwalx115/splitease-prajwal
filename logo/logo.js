// SplitEasyLogo.jsx
import React from 'react';
import './SplitEasyLogo.css';

export default function SplitEasyLogo({ onClick }) {
    return (
        <a href="#top" className="spliteasy-logo" onClick={onClick}>
            <span className="spliteasy-logo__icon" aria-hidden="true">
                <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    {/* Top arrow pointing right */}
                    <path d="M5 8h13" />
                    <path d="M14 4l4 4-4 4" />
                    {/* Bottom arrow pointing left */}
                    <path d="M19 16H6" />
                    <path d="M10 12l-4 4 4 4" />
                </svg>
            </span>
            <span className="spliteasy-logo__text">
                <span className="spliteasy-logo__split">Split</span>
                <span className="spliteasy-logo__easy">Easy</span>
            </span>
        </a>
    );
}