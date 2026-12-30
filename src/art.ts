export const scene = `<svg aria-hidden="true" viewBox="0 0 600 260" preserveAspectRatio="xMaxYMax slice"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#59958a"/><stop offset=".64" stop-color="#f9d49c"/></linearGradient><linearGradient id="fade"><stop stop-color="#103d34"/><stop offset=".56" stop-color="#103d34" stop-opacity="0"/></linearGradient><path id="pine" d="M0 0l-7 19h4l-8 15h6l-10 18h13v7h4v-7h13L5 34h6L3 19h4Z"/></defs><path fill="url(#sky)" d="M0 0H600V260H0Z"/><circle cx="430" cy="90" r="53" fill="#ffce82"/><path fill="#779e88" d="M0 156L210 66 246 83 298 54 367 111 411 100 460 127 552 49 600 93V260H0"/><path fill="#417f70" d="M0 185L190 99 265 129 325 113 418 154 516 112 600 71V260H0"/><path fill="#225d50" d="M0 110Q220 116 365 187Q490 168 600 121V260H0"/><path fill="#57916d" d="M0 260Q350 159 600 196V260"/><path fill="#f3c484" d="M241 260Q254 222 420 207T458 184Q578 197 423 214T331 260"/><path fill="#103d34" d="M0 160Q210 181 265 260H0M361 260Q530 208 600 185V260"/>${Array.from(
  { length: 36 },
  (_, i) => {
    let x = i < 18 ? i * 14 : 610 - (i - 18) * 9,
      s =
        0.3 +
        Math.abs(Math.sin(i * 12)) * (i < 18 ? 1 : 1.8) * (1 - (i % 18) / 19);
    return (
      '<use href="#pine" fill="#103d34" transform="translate(' +
      x +
      " " +
      (198 + (i % 18) * 3.8 - s * 55) +
      ") scale(" +
      s +
      ')"/>'
    );
  },
).join("")}<path fill="url(#fade)" d="M0 0H600V260H0Z"/></svg>`;
