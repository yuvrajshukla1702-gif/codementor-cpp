import React from "react";
export default function dynamic(load, options) {
  const Component = React.lazy(() => load().then((m) => ({ default: m.default || m })));
  return function PreviewComponent(props) {
    return (
      <React.Suspense fallback={options?.loading?.() || null}>
        <Component {...props} />
      </React.Suspense>
    );
  };
}
