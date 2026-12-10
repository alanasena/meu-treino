type P = { size?: number };

const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
});

export const IconeHalter = ({ size = 24 }: P) => (
  <svg {...base(size)}>
    <path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" />
  </svg>
);

export const IconeCalendario = ({ size = 24 }: P) => (
  <svg {...base(size)}>
    <rect x="3" y="4.5" width="18" height="16" rx="3" />
    <path d="M3 9.5h18M8 2.5v4M16 2.5v4" />
  </svg>
);

export const IconeLapis = ({ size = 24 }: P) => (
  <svg {...base(size)}>
    <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z" />
  </svg>
);

export const IconeSeta = ({ size = 18 }: P) => (
  <svg {...base(size)}>
    <path d="M9 6l6 6-6 6" />
  </svg>
);

export const IconeVoltar = ({ size = 22 }: P) => (
  <svg {...base(size)}>
    <path d="M15 6l-6 6 6 6" />
  </svg>
);

export const IconeCheck = ({ size = 16 }: P) => (
  <svg {...base(size)} strokeWidth={3}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

export const IconeTrocar = ({ size = 16 }: P) => (
  <svg {...base(size)}>
    <path d="M4 8h13l-3-3M20 16H7l3 3" />
  </svg>
);

export const IconeLixo = ({ size = 18 }: P) => (
  <svg {...base(size)}>
    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
  </svg>
);

export const IconeCima = ({ size = 18 }: P) => (
  <svg {...base(size)}>
    <path d="M6 15l6-6 6 6" />
  </svg>
);

export const IconeBaixo = ({ size = 18 }: P) => (
  <svg {...base(size)}>
    <path d="M6 9l6 6 6-6" />
  </svg>
);

export const IconeFlecha = ({ size = 18 }: P) => (
  <svg {...base(size)}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

export const IconeFogo = ({ size = 18 }: P) => (
  <svg {...base(size)}>
    <path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5.5 1-8.5z" />
  </svg>
);

export const IconeRelogio = ({ size = 18 }: P) => (
  <svg {...base(size)}>
    <circle cx="12" cy="13" r="8" />
    <path d="M12 9v4l2.5 2M9.5 2.5h5" />
  </svg>
);

export const IconeCorrida = ({ size = 18 }: P) => (
  <svg {...base(size)}>
    <circle cx="14" cy="4.5" r="1.8" />
    <path d="M7 21l3-6 3 2 1 5M10 15l1-6 4 3 3 0M11 9l-4 1-1 3" />
  </svg>
);

export const IconeGota = ({ size = 22 }: P) => (
  <svg {...base(size)}>
    <path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" />
  </svg>
);

export const IconeCamera = ({ size = 20 }: P) => (
  <svg {...base(size)}>
    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
    <circle cx="12" cy="13" r="3.5" />
  </svg>
);

export const IconePrato = ({ size = 24 }: P) => (
  <svg {...base(size)}>
    <circle cx="12" cy="13" r="7" />
    <circle cx="12" cy="13" r="3.5" />
    <path d="M12 2.5v2" />
  </svg>
);

export const IconeMais = ({ size = 18 }: P) => (
  <svg {...base(size)} strokeWidth={2.5}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const IconeMenos = ({ size = 18 }: P) => (
  <svg {...base(size)} strokeWidth={2.5}>
    <path d="M5 12h14" />
  </svg>
);

export const IconeLista = ({ size = 24 }: P) => (
  <svg {...base(size)}>
    <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />
  </svg>
);

export const IconeTrofeu = ({ size = 20 }: P) => (
  <svg {...base(size)}>
    <path d="M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 20h6M10 17h4" />
  </svg>
);

export const IconeNuvem = ({ size = 12 }: P) => (
  <svg {...base(size)} strokeWidth={2.4}>
    <path d="M7 18a4 4 0 0 1-.6-7.96A5.5 5.5 0 0 1 17 9.5a3.75 3.75 0 0 1 .5 7.47V18z" />
  </svg>
);

export const IconeImagem = ({ size = 18 }: P) => (
  <svg {...base(size)}>
    <rect x="3" y="4" width="18" height="16" rx="3" />
    <circle cx="9" cy="10" r="1.8" />
    <path d="M21 16l-5-5-9 9" />
  </svg>
);

export const IconeTexto = ({ size = 20 }: P) => (
  <svg {...base(size)}>
    <path d="M5 6h14M5 11h14M5 16h9" />
  </svg>
);

export const IconeGrafico = ({ size = 24 }: P) => (
  <svg {...base(size)}>
    <path d="M3 19h18M5 15l4.5-4.5 3.5 3 6-6.5" />
    <path d="M15 7h4v4" />
  </svg>
);
