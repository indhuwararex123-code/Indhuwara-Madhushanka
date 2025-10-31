
import React from 'react';

const Reports: React.FC = () => {
  // This is a placeholder. A real implementation would fetch
  // practice history from a context or state management store
  // and use a charting library like Recharts to display data.
  
  return (
    <div className="p-4 md:p-8 space-y-6">
      <h1 className="text-3xl font-bold text-gray-800 dark:text-white">Performance Reports</h1>
      
      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md text-center">
        <h2 className="text-xl font-semibold text-gray-700 dark:text-gray-200">Coming Soon</h2>
        <p className="text-gray-500 dark:text-gray-400 mt-2">
          Your performance trends and personalized recommendations will appear here after you complete more practice sessions.
        </p>
      </div>
    </div>
  );
};

export default Reports;
