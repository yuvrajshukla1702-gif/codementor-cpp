import React from "react";
export function CodeEditor({ value, onChange, height }) {
  return (
    <textarea
      style={{
        height: height || "100%",
        width: "100%",
        fontFamily: "monospace",
        fontSize: 15,
        padding: 18,
        background: "#0a0e14",
        color: "#e4eafb",
        resize: "none",
        lineHeight: "1.6",
      }}
      aria-label="Practice editor"
      spellCheck={false}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
