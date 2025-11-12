//
// MDbag — main.js
// -----------------------------------------------------------------------------
// Este archivo contiene toda la lógica de la aplicación del lado del cliente.
// Está dividido por secciones, cada una con un encabezado claro.
// IMPORTANTE: Esta versión NO incluye Importar/Exportar JSON.
// -----------------------------------------------------------------------------


// =============================================================================
// 1) CONFIGURACIÓN DE TEMA (claro/oscuro) con localStorage
// =============================================================================
(function(){
  const THEME_KEY = 'mdbag-theme';
  const root = document.documentElement;
  const themeToggle = document.getElementById('themeToggle');

  // 1.1) Detectar preferencia y aplicar tema inicial
  const saved = localStorage.getItem(THEME_KEY);
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  root.setAttribute('data-theme', saved || (prefersDark ? 'dark' : 'light'));
  if (themeToggle) themeToggle.checked = (root.getAttribute('data-theme') === 'dark');

  // 1.2) Escuchar cambios del switch para alternar tema
  themeToggle?.addEventListener('change', () => {
    const next = themeToggle.checked ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    localStorage.setItem(THEME_KEY, next);
  });


  // =============================================================================
  // 2) ALERTA (TOAST) DE INTERFAZ PARA CONFIRMACIONES
  // =============================================================================
  // Se usa para notificar acciones como "registro creado" o "actualizado".
  const toast = document.getElementById('alertToast');
  document.getElementById('btnAlert')?.addEventListener('click', () => {
    if (!toast) return;
    new bootstrap.Toast(toast).show();
  });


  // =============================================================================
  // 3) CRUD EN registros.html (Crear, Leer, Actualizar, Eliminar)
  // =============================================================================
  // Esta sección solo se activa si la página declara data-page="registros".
  if (document.body.dataset.page === 'registros') {

    // 3.1) Claves y referencias del DOM
    const LS_KEY = 'mdbag-registros';                 // Clave para localStorage
    const form = document.getElementById('formRegistro');
    const tableBody = document.getElementById('tablaBody');
    const search = document.getElementById('buscar');

    // Modal de edición
    const modal = document.getElementById('editModal');
    const editForm = document.getElementById('formEditar');
    let editId = null;

    // 3.2) Utilidades: cargar/guardar datos y helpers
    function load() {
      // Cargar arreglo de registros desde localStorage
      try { return JSON.parse(localStorage.getItem(LS_KEY) || '[]'); }
      catch { return []; }
    }

    function save(data) {
      // Guardar arreglo de registros en localStorage
      localStorage.setItem(LS_KEY, JSON.stringify(data));
    }

    function uid() {
      // Generar identificador sencillo
      return Date.now().toString(36) + Math.random().toString(36).slice(2,8);
    }

    function serialize(form) {
      // Convertir un formulario en objeto plano {campo:valor}
      const fd = new FormData(form);
      const obj = {};
      fd.forEach((v,k)=> obj[k]=v.toString());
      return obj;
    }

    // 3.3) Renderizar la tabla filtrando por el campo de búsqueda
    function render() {
      const q = (search?.value || '').toLowerCase().trim();
      const data = load();
      tableBody.innerHTML = '';

      data
        .filter(r => {
          const blob = (r.fecha+' '+r.tipo+' '+r.medico+' '+r.detalles).toLowerCase();
          return !q || blob.includes(q);
        })
        .forEach(r => {
          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td class="text-truncate">${r.fecha || ''}</td>
            <td class="text-truncate">${r.tipo || ''}</td>
            <td class="text-truncate">${r.medico || ''}</td>
            <td class="text-truncate" title="${r.detalles||''}">${(r.detalles||'').slice(0,60)}${(r.detalles||'').length>60?'…':''}</td>
            <td class="text-nowrap text-end">
              <button class="btn btn-sm btn-outline-primary me-2" data-action="edit" data-id="${r.id}">
                <i class="bi bi-pencil"></i>
              </button>
              <button class="btn btn-sm btn-outline-danger" data-action="del" data-id="${r.id}">
                <i class="bi bi-trash"></i>
              </button>
            </td>
          `;
          tableBody.appendChild(tr);
        });
    }

    // 3.4) Crear un nuevo registro desde el formulario lateral
    form?.addEventListener('submit', (e)=>{
      e.preventDefault();
      const r = serialize(form);
      const data = load();
      data.unshift({ id: uid(), ...r });
      save(data);
      form.reset();
      render();

      // Mostrar confirmación con Toast
      const t = bootstrap.Toast.getOrCreateInstance(document.getElementById('alertToast'));
      document.querySelector('#alertToast .toast-body').textContent = 'Registro creado.';
      t.show();
    });

    // 3.5) Delegación de eventos para Editar/Eliminar en la tabla
    document.getElementById('tabla')?.addEventListener('click', (e)=>{
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const id = btn.dataset.id;
      let data = load();
      const item = data.find(x=>x.id===id);

      // 3.5.1) Eliminar registro
      if (btn.dataset.action==='del') {
        if (confirm('¿Eliminar este registro?')) {
          data = data.filter(x=>x.id!==id);
          save(data);
          render();
          const t = bootstrap.Toast.getOrCreateInstance(document.getElementById('alertToast'));
          document.querySelector('#alertToast .toast-body').textContent = 'Registro eliminado.';
          t.show();
        }
      }
      // 3.5.2) Editar registro: precarga en modal
      else if (btn.dataset.action==='edit') {
        editId = id;
        editForm.elements['fecha'].value = item?.fecha || '';
        editForm.elements['tipo'].value = item?.tipo || '';
        editForm.elements['medico'].value = item?.medico || '';
        editForm.elements['detalles'].value = item?.detalles || '';
        new bootstrap.Modal(modal).show();
      }
    });

    // 3.6) Guardar cambios desde el modal de edición
    editForm?.addEventListener('submit', (e)=>{
      e.preventDefault();
      const patch = serialize(editForm);
      const data = load();
      const idx = data.findIndex(x=>x.id===editId);
      if (idx>=0) {
        data[idx] = { ...data[idx], ...patch };
        save(data);
        render();
        bootstrap.Modal.getInstance(modal).hide();
        const t = bootstrap.Toast.getOrCreateInstance(document.getElementById('alertToast'));
        document.querySelector('#alertToast .toast-body').textContent = 'Registro actualizado.';
        t.show();
      }
    });

    // 3.7) Búsqueda reactiva
    search?.addEventListener('input', render);

    // 3.8) Primera renderización
    render();
  }
})();
