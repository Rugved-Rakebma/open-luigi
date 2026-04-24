import React from 'react';

interface AppLogoProps {
  className?: string;
  width?: number | string;
  height?: number | string;
  color?: string;
  animated?: boolean;
}

export const AppLogo: React.FC<AppLogoProps> = ({
  className = '',
  width = 32,
  height = 32,
  color = 'currentColor',
  animated = false
}) => {
  // Animation styles when animated prop is true
  const animationStyles = animated ? (
    <style>{`
      @keyframes pulse-opacity {
        0% { opacity: 1; }
        50% { opacity: 0.2; }
        100% { opacity: 1; }
      }
      #app-logo-top-right { animation: pulse-opacity 2.25s infinite; animation-delay: 0s; }
      #app-logo-top-center-bot { animation: pulse-opacity 2.25s infinite; animation-delay: 0.25s; }
      #app-logo-top-center-top { animation: pulse-opacity 2.25s infinite; animation-delay: 0.5s; }
      #app-logo-top-left { animation: pulse-opacity 2.25s infinite; animation-delay: 0.75s; }
      #app-logo-center-left-top { animation: pulse-opacity 2.25s infinite; animation-delay: 1s; }
      #app-logo-center-left-bot { animation: pulse-opacity 2.25s infinite; animation-delay: 1.25s; }
      #app-logo-bot-left { animation: pulse-opacity 2.25s infinite; animation-delay: 1.5s; }
      #app-logo-bot-center-top { animation: pulse-opacity 2.25s infinite; animation-delay: 1.75s; }
      #app-logo-bot-center-bot { animation: pulse-opacity 2.25s infinite; animation-delay: 2s; }
      #app-logo-bot-right { animation: pulse-opacity 2.25s infinite; animation-delay: 2.25s; }
    `}</style>
  ) : null;

  return (
    <>
      {animationStyles}
      <svg 
        width={width} 
        height={height} 
        viewBox="0 0 171.97916 171.97917" 
        className={className}
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Open Luigi Logo"
      >
        <title>Open Luigi Logo</title>
        <g style={{ fill: color }}>
          {/* Following the C pattern from top-right, counter-clockwise */}
          <path id="app-logo-top-right" d="M116.417 54.657v-50l50 50z"/>
          <path id="app-logo-top-center-top" d="M59.42 5.128h48l-48 48Z"/>
          <path id="app-logo-top-center-bot" d="M112.03 54.715h-48l48-48Z"/>
          <path id="app-logo-top-left" d="M54.897 55.715h-50l50-50Z"/>
          <path id="app-logo-center-left-top" d="M54.439 59.761v48l-48-48Z"/>
          <path id="app-logo-center-left-bot" d="M4.851 112.37v-48l48 48Z"/>
          <path id="app-logo-bot-left" d="M55.033 117.475v50l-50-50z"/>
          <path id="app-logo-bot-center-top" d="M59.42 117.417h48l-48 48z"/>
          <path id="app-logo-bot-center-bot" d="M112.03 167.004h-48l48-48z"/>
          <path id="app-logo-bot-right" d="M116.553 116.417h50l-50 50z"/>
        </g>
      </svg>
    </>
  );
};