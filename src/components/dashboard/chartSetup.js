import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';

let isRegistered = false;

export function ensureChartsRegistered() {
  if (isRegistered) return;
  ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    PointElement,
    LineElement,
    Filler,
    Tooltip,
    Legend
  );
  isRegistered = true;
}

export const BASE_CHART_FONT = {
  family: '"Geist", "Inter", system-ui, sans-serif',
  size: 11,
};

export const BASE_TOOLTIP_STYLE = {
  backgroundColor: 'rgba(13, 27, 45, 0.96)',
  titleColor: '#F8FAFC',
  bodyColor: '#E2E8F0',
  borderColor: 'rgba(255, 255, 255, 0.16)',
  borderWidth: 1,
  padding: 10,
  cornerRadius: 10,
  displayColors: true,
  boxPadding: 5,
  titleFont: {
    ...BASE_CHART_FONT,
    size: 12,
    weight: '600',
  },
  bodyFont: BASE_CHART_FONT,
};
