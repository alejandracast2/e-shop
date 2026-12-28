<template>
  <footer class="site-footer">
    <div class="footer-grid">
      <section class="footer-brand">
        <p class="eyebrow">La Cantina</p>
        <h2>Cerveza y aguardiente</h2>
        <p>Pide a domicilio en Bucaramanga y Floridablanca.</p>
      </section>
      <section>
        <h3>Tienda</h3>
        <ul>
          <li><RouterLink to="/">Inicio</RouterLink></li>
          <li><RouterLink to="/products">Catálogo</RouterLink></li>
          <li><RouterLink to="/ayuda">Preguntas frecuentes</RouterLink></li>
        </ul>
      </section>
      <section>
        <h3>Mi cuenta</h3>
        <ul>
          <li><RouterLink to="/account">Mi perfil</RouterLink></li>
          <li><RouterLink to="/account/orders">Mis pedidos</RouterLink></li>
        </ul>
      </section>
    </div>
    <div class="footer-bottom">
      <span>La Cantina · <a href="/categorias/creditos.html" target="_blank" rel="noopener">Créditos de imágenes</a></span>
      <span>Venta exclusiva para mayores de edad · Consume con moderación</span>
    </div>
  </footer>
</template>

<style scoped>
.site-footer {
  display: grid;
  gap: 18px;
  padding: 20px max(20px, (100% - 1280px) / 2) 14px;
  background: var(--ink);
  --text-primary: white;
  --text-secondary: #dae7ff;
  --text-brand: var(--text-accent);
  margin-top: 32px;
}

.footer-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) repeat(2, minmax(180px, 0.75fr));
  gap: 24px;
  padding-top: 24px;

}

.eyebrow {
  margin: 0 0 12px;
  color: var(--text-brand);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.24em;
  text-transform: uppercase;
}

.footer-brand h2 {
  margin: 0;
  color: var(--text-primary);
  font-family: var(--font-display);
  font-size: 30px;
  letter-spacing: -0.05em;
}

.footer-brand p:last-child {
  margin: 14px 0 0;
  max-width: 48ch;
  color: var(--text-secondary);
  line-height: 1.7;
}

section h3 {
  margin: 0 0 14px;
  color: var(--text-primary);
  font-size: 13px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}

ul {
  display: grid;
  gap: 10px;
  padding: 0;
  margin: 0;
  list-style: none;
}

li,
a {
  color: var(--text-secondary);
  text-decoration: none;
}

.footer-bottom {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 0 10px;
  color: var(--text-secondary);
  font-size: 12px;
  border-top:1px solid #ffffff38;
  letter-spacing:.03em;
  text-transform: uppercase;
}

@media (max-width: 900px) {
  .site-footer { padding-top:18px }
  .footer-brand h2 { font-size:29px }
  .site-footer a { display:inline-flex; align-items:center; min-height:42px }
  .site-footer ul { gap:0 }
  .footer-grid,
  .footer-bottom {
    grid-template-columns: 1fr;
  }

  .footer-bottom {
    flex-direction: column;
  }
}
a:hover { color:var(--text-accent) }
</style>
