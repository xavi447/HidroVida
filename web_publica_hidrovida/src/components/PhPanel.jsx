import { useMemo } from 'react';
import './PhPanel.css';

const PhPanel = ({ phValue = 7.2 }) => {

  const { statusInfo, angle } = useMemo(() => {
    let calculatedAngle = 0;
    let info = {};

    if (phValue >= 6.5 && phValue <= 8.5) {
      // Verde (Seguro): pH entre 6.5 y 8.5. Lo posicionamos en la zona verde (20 a 80 grados)
      calculatedAngle = 20 + ((phValue - 6.5) / 2) * 60;
      info = { text: 'SEGURO', color: '#33BF00', darkColor: '#24A7B5' };
    } else if ((phValue >= 5.5 && phValue < 6.5) || (phValue > 8.5 && phValue <= 9.5)) {
      // Amarillo (Precaución): un poco bajo o un poco alto. Lo posicionamos en la zona amarilla (~120 grados)
      calculatedAngle = 120;
      info = { text: 'PRECAUCIÓN', color: '#F0D000', darkColor: '#D4B800' };
    } else {
      // Rojo (Peligro): muy bajo o muy alto. Lo posicionamos en la zona roja (~165 grados)
      calculatedAngle = 165;
      info = { text: 'PELIGRO', color: '#FF0000', darkColor: '#C0392B' };
    }

    return { statusInfo: info, angle: calculatedAngle };
  }, [phValue]);

  return (
    <div className="ph-panel-container">
      <div className="ph-panel-card">
        <h2 className="ph-panel-title">¿Como estan tu nivel de ph de agua hoy?</h2>

        <div className="ph-gauge-wrapper">
          <svg
            width="100%"
            height="100%"
            viewBox="0 0 492 300"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="ph-gauge-svg"
          >

            <path d="M491.013 229.984C491.013 168.989 465.147 110.491 419.106 67.3608C373.064 24.2304 310.619 4.60504e-06 245.506 0C180.394 -4.60504e-06 117.949 24.2304 71.9072 67.3608C25.8658 110.491 9.83169e-06 168.989 0 229.984L70.2581 229.984C70.2581 186.444 88.7217 144.687 121.587 113.9C154.453 83.1122 199.028 65.816 245.506 65.816C291.985 65.816 336.56 83.1122 369.426 113.9C402.291 144.687 420.755 186.444 420.755 229.984H491.013Z" fill="#33BF00" fillOpacity="0.2" />


            <path d="M315.988 10.4932C279.721 -0.334388 241.285 -2.82626 203.816 3.22096C166.347 9.26817 130.908 23.6831 100.39 45.2894C69.8727 66.8956 45.1416 95.0809 28.2152 127.545C11.2889 160.009 2.64704 195.832 2.99497 232.09L71.9688 231.487C71.7205 205.605 77.8892 180.034 89.9717 156.861C102.054 133.687 119.708 113.568 141.492 98.1446C163.276 82.7216 188.574 72.4318 215.32 68.1152C242.066 63.7985 269.503 65.5773 295.391 73.3063L315.988 10.4932Z" fill="#33BF00" />


            <path d="M491.013 229.984C491.013 199.782 484.778 169.876 472.666 141.973C460.553 114.07 442.799 88.7168 420.417 67.3608L371.643 113.9C387.62 129.144 400.293 147.242 408.939 167.16C417.586 187.078 422.036 208.425 422.036 229.984H491.013Z" fill="#FF0000" />


            <path d="M435.407 83.0497C404.64 47.7004 363.481 21.9554 317.237 9.13416L297.991 72.3362C331.001 81.4883 360.381 99.8657 382.343 125.099L435.407 83.0497Z" fill="#F0D000" />


            <g transform={`rotate(${angle}, 245.5, 230)`} style={{ transition: 'transform 1s ease-out' }}>
              <circle cx="35" cy="230" r="18" fill="white" />
              <circle cx="35" cy="230" r="8" fill={statusInfo.color} />
            </g>


            <g transform="translate(0, -10)">
              <path d="M238.438 150.975L229.767 142.304L225.047 147.025L238.438 160.416L265.22 133.634L260.499 128.913L238.438 150.975Z" fill={statusInfo.darkColor} />
              <path d="M245.133 195.868L224.458 184.844C218.563 181.709 213.633 177.027 210.198 171.302C206.763 165.577 204.953 159.024 204.96 152.348V108.827C204.96 107.051 205.666 105.348 206.922 104.093C208.177 102.837 209.88 102.132 211.656 102.132H278.611C280.386 102.132 282.089 102.837 283.345 104.093C284.601 105.348 285.306 107.051 285.306 108.827V152.348C285.314 159.024 283.503 165.577 280.068 171.302C276.633 177.027 271.704 181.709 265.809 184.844L245.133 195.868ZM211.656 108.827V152.348C211.652 157.81 213.135 163.171 215.946 167.854C218.757 172.538 222.789 176.369 227.611 178.935L245.133 188.279L262.655 178.939C267.478 176.372 271.511 172.541 274.322 167.856C277.132 163.172 278.615 157.811 278.611 152.348V108.827H211.656Z" fill={statusInfo.darkColor} />
            </g>
          </svg>

          <div className="ph-gauge-text">
            <div className="ph-gauge-label">ESTADO GENERAL:</div>
            <div className="ph-gauge-status" style={{ color: statusInfo.darkColor }}>
              {statusInfo.text}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PhPanel;
