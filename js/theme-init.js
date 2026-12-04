// Aplica o tema salvo antes da página aparecer (evita o "piscar" entre claro e escuro).
(function () {
  try {
    var tema = localStorage.getItem('eto_theme');
    if (tema === 'dark' || tema === 'light') {
      document.documentElement.setAttribute('data-theme', tema);
    }
  } catch (e) {
    /* sem localStorage: segue o tema do sistema */
  }
})();
