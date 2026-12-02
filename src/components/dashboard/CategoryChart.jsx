import React, { useMemo } from 'react';
import { PieChart } from 'lucide-react';
import ChartCanvas from '../analytics/ChartCanvas.jsx';
import { CATEGORIES, CATEGORY_COLORS } from '../../utils/constants.js';

export default function CategoryChart({ documents }) {
  const { hasData, chartData, chartOptions } = useMemo(() => {
    const counts = CATEGORIES.map((cat) => ({
      cat,
      count: documents.filter((d) => d.category === cat).length,
    })).filter((item) => item.count > 0);

    return {
      hasData: counts.length > 0,
      chartData: {
        labels: counts.map((c) => c.cat),
        datasets: [
          {
            data: counts.map((c) => c.count),
            backgroundColor: counts.map((c) => CATEGORY_COLORS[c.cat] || '#9675D4'),
            borderWidth: 2,
            borderColor: '#FFFFFF',
            hoverOffset: 6,
          },
        ],
      },
      chartOptions: {
        cutout: '64%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              boxWidth: 12,
              padding: 14,
              color: '#292638',
              font: { family: 'Plus Jakarta Sans, Inter, sans-serif', size: 12.5, weight: '600' },
            },
          },
        },
      },
    };
  }, [documents]);

  return (
    <div className="lv-card">
      <div className="lv-card-header">
        <div className="lv-card-title-group">
          <h3 className="card-heading">Category Distribution</h3>
          <span className="supporting-text">Breakdown of documents stored in IndexedDB</span>
        </div>
        <PieChart size={20} style={{ color: 'var(--purple-primary)' }} />
      </div>

      {!hasData ? (
        <div style={{ padding: '44px 16px', textAlign: 'center' }} className="supporting-text">
          Upload documents to visualize your category distribution.
        </div>
      ) : (
        <ChartCanvas
          type="doughnut"
          data={chartData}
          options={chartOptions}
          ariaLabel="Document category distribution chart"
        />
      )}
    </div>
  );
}
