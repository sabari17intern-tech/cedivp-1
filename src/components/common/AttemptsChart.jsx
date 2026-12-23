import React, { useMemo } from 'react';
import { attemptsChartSvg } from '../../services/chartSvg';

// One graph: attempts along the bottom, marks (out of 10) up the side, one line per round.
const AttemptsChart = ({ series, height = 280 }) => {
  const svg = useMemo(() => attemptsChartSvg(series, { width: 640, height }), [series, height]);
  // The SVG is built from numbers and fixed labels only, so it is safe to inject.
  return <div style={{ maxWidth: '720px' }} dangerouslySetInnerHTML={{ __html: svg }} />;
};

export default AttemptsChart;
