import React from "react";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";

//  REGISTRAR TODOS LOS COMPONENTES NECESARIOS
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const Grafica = ({ etiquetas, datos, label = "Cantidad" }) => {
  const data = {
    labels: etiquetas,
    datasets: [
      {
        label,
        data: datos,
        backgroundColor: [
          "rgba(18, 59, 50, 0.88)",
          "rgba(39, 134, 111, 0.84)",
          "rgba(91, 157, 132, 0.8)",
          "rgba(145, 190, 170, 0.8)",
          "rgba(188, 216, 203, 0.9)",
        ],
        borderColor: [
          "rgba(18, 59, 50, 1)",
          "rgba(39, 134, 111, 1)",
          "rgba(91, 157, 132, 1)",
          "rgba(145, 190, 170, 1)",
          "rgba(188, 216, 203, 1)",
        ],
        borderWidth: 2,
        borderRadius: 8,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: true,
    plugins: {
      title: {
        display: false,
        font: {
          family: "Inter, sans-serif",
        },
      },
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: "#123b32",
        padding: 12,
        borderRadius: 8,
        bodyFont: {
          family: "Inter, sans-serif",
          size: 13,
        },
        titleFont: {
          family: "Inter, sans-serif",
          size: 12,
          weight: "600",
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          precision: 0,
          color: "#687773",
          font: {
            family: "Inter, sans-serif",
            size: 10,
          },
        },
        grid: {
          color: "rgba(18, 59, 50, 0.08)",
        },
        border: {
          display: false,
        },
      },
      x: {
        grid: {
          display: false,
        },
        ticks: {
          color: "#687773",
          maxRotation: 35,
          minRotation: 0,
          font: {
            family: "Inter, sans-serif",
            size: 10,
          },
        },
        border: {
          display: false,
        },
      },
    },
  };

  return (
    <div style={{ position: "relative", height: "300px" }}>
      <Bar data={data} options={options} />
    </div>
  );
};

export default Grafica;
