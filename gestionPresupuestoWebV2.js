import {
    CrearGasto,         // Constructor para crear el objeto gasto
    anyadirGasto,       // Función para añadir el objeto al array global
    listarGastos,       // Función para obtener la lista actual de gastos
    borrarGasto,        // Función para eliminar un gasto por ID
    editarGasto         // Asumimos que esta función existe y funciona por referencia
} from './gestionPresupuesto.js'; 

// --- 1. DEFINICIÓN DEL COMPONENTE WEB PERSONALIZADO <mi-gasto> ---

class MiGasto extends HTMLElement {
    constructor() {
        super();
        
        this.attachShadow({ mode: 'open' });
        
        const template = document.getElementById('mi-gasto-template');
        const content = template.content.cloneNode(true);
        this.shadowRoot.appendChild(content);

        this._descripcionDiv = this.shadowRoot.getElementById('gasto-descripcion');
        this._valorDiv = this.shadowRoot.getElementById('gasto-valor');
        this._fechaDiv = this.shadowRoot.getElementById('gasto-fecha');
        this._etiquetasDiv = this.shadowRoot.getElementById('gasto-etiquetas');
        this._botonBorrar = this.shadowRoot.getElementById('boton-borrar');
        this._botonEdicion = this.shadowRoot.getElementById('boton-edicion');
        this._formEdicion = this.shadowRoot.getElementById('formulario-edicion');
        this._botonCancelar = this.shadowRoot.getElementById('boton-cancelar');
        this._formGuardar = this.shadowRoot.getElementById('formulario-edicion');

        this._editDescripcion = this.shadowRoot.getElementById('edit-descripcion');
        this._editValor = this.shadowRoot.getElementById('edit-valor');
        this._editFecha = this.shadowRoot.getElementById('edit-fecha');
        this._editEtiquetas = this.shadowRoot.getElementById('edit-etiquetas');

        this._gasto = null;

        this._addEventListeners();
    }

    set gasto(gastoObj) {
        this._gasto = gastoObj;
        this._render();
    }

    get gasto() {
        return this._gasto;
    }

    _render() {
        if (!this._gasto) return;
        
        // Formatear la fecha a YYYY-MM-DD para el input de edición
        const fechaObj = new Date(this._gasto.fecha);
        const fechaISO = fechaObj.toISOString().split('T')[0];

        // Mostrar los datos
        this._descripcionDiv.textContent = `Descripción: ${this._gasto.descripcion}`;
        this._valorDiv.textContent = `Valor: ${this._gasto.valor.toFixed(2)}€`;
        this._fechaDiv.textContent = `Fecha: ${fechaISO}`;
        this._etiquetasDiv.textContent = `Etiquetas: ${this._gasto.etiquetas.join(', ')}`;

        // Rellenar campos del formulario de edición con datos actuales
        this._editDescripcion.value = this._gasto.descripcion;
        this._editValor.value = this._gasto.valor;
        this._editFecha.value = fechaISO;
        this._editEtiquetas.value = this._gasto.etiquetas.join(', ');
    }

    _addEventListeners() {
        this._botonEdicion.addEventListener('click', () => {
            this._formEdicion.classList.toggle('hidden');
        });

        this._botonCancelar.addEventListener('click', (e) => {
            e.preventDefault();
            this._formEdicion.classList.add('hidden');
        });

        // Lógica de borrado usando borrarGasto(id)
        this._botonBorrar.addEventListener('click', () => {
            if (confirm(`¿Estás seguro de que quieres borrar el gasto "${this._gasto.descripcion}"?`)) {
                // Llama a la función de lógica con el ID
                borrarGasto(this._gasto.id); 
                // Notificar a la aplicación principal para recargar la lista
                this.dispatchEvent(new CustomEvent('gasto-eliminado', { bubbles: true }));
            }
        });

        this._formGuardar.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const datosEditados = {
                descripcion: this._editDescripcion.value,
                valor: parseFloat(this._editValor.value),
                // La fecha en el formulario es YYYY-MM-DD
                fecha: this._editFecha.value,
                etiquetas: this._editEtiquetas.value.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0)
            };
            
            // Asumiendo que editarGasto en tu lógica actualiza el objeto por referencia
            // y que la estructura de la función es: editarGasto(gastoAEditar, nuevosDatos)
            if (editarGasto(this._gasto, datosEditados)) {
                this._render();
                this._formEdicion.classList.add('hidden');
                
                this.dispatchEvent(new CustomEvent('gasto-actualizado', { bubbles: true }));
            }
        });
    }
}

customElements.define('mi-gasto', MiGasto);


// --- 2. LÓGICA DE INICIALIZACIÓN DE LA APLICACIÓN ---

const listaGastosContainer = document.getElementById('lista-gastos');
const nuevoGastoForm = document.getElementById('nuevo-gasto-form');

/**
 * Función para renderizar todos los gastos en la lista.
 */
function renderizarGastos() {
    listaGastosContainer.innerHTML = ''; 

    // Usar listarGastos() para obtener el array actualizado
    listarGastos().forEach(gasto => {
        const miGastoElement = new MiGasto();
        miGastoElement.gasto = gasto;
        listaGastosContainer.appendChild(miGastoElement);
    });
}

/**
 * Manejador del formulario de creación de gastos.
 */
nuevoGastoForm.addEventListener('submit', (e) => {
    e.preventDefault(); 

    const descripcion = document.getElementById('descripcion').value;
    const valor = document.getElementById('valor').value;
    const fecha = document.getElementById('fecha').value;
    const etiquetas = document.getElementById('etiquetas').value.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);

    // 1. Crear la instancia del objeto gasto usando el constructor
    const nuevoGasto = new CrearGasto(descripcion, valor, fecha, ...etiquetas);
    
    // 2. Añadir el objeto al array global usando anyadirGasto
    anyadirGasto(nuevoGasto);

    // Si se añade correctamente, limpiar el formulario y renderizar
    nuevoGastoForm.reset();
    renderizarGastos();
});

document.addEventListener('gasto-eliminado', renderizarGastos);
document.addEventListener('gasto-actualizado', renderizarGastos);


// --- 3. DATOS DE PRUEBA Y ARRANQUE ---

function inicializarDatosDePrueba() {
    // Usar listarGastos() para verificar la longitud del array global
    if (listarGastos().length === 0) {
        // Usar la misma lógica de creación y adición
        anyadirGasto(new CrearGasto('Compra Supermercado', 75.50, '2025-11-19', 'comida', 'hogar'));
        anyadirGasto(new CrearGasto('Cine y Palomitas', 22.00, '2025-11-18', 'ocio'));
        anyadirGasto(new CrearGasto('Gasolina Coche', 60.00, '2025-11-15', 'transporte'));
    }
}

function initApp() {
    inicializarDatosDePrueba();
    renderizarGastos();
}

document.addEventListener('DOMContentLoaded', initApp);

const STORAGE_KEY = "mis-gastos-v2";

function guardarEnLocalStorage() {
    const lista = listarGastos();      // obtenemos todos los gastos
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lista));
    alert("Gastos guardados correctamente.");
}

function cargarDesdeLocalStorage() {
    const datos = localStorage.getItem(STORAGE_KEY);

    if (!datos) {
        alert("No hay datos guardados.");
        return;
    }

    const listaRecuperada = JSON.parse(datos);

    // Vaciar array global antes de cargar
    // ⚠️ Necesitas acceso al array global: si está exportado como 'gastos', úsalo.
    import('./gestionPresupuesto.js').then(module => {
        const gastos = module.gastos;
        gastos.length = 0; // vaciar array

        // Reconstruir objetos Gasto
        listaRecuperada.forEach(g => {
            const obj = new module.CrearGasto(g.descripcion, g.valor, g.fecha, ...g.etiquetas);
            obj.id = g.id; // mantener mismo ID
            module.anyadirGasto(obj);
        });

        renderizarGastos();
        alert("Datos cargados correctamente.");
    });
}

document.getElementById('btn-guardar').addEventListener('click', guardarEnLocalStorage);
document.getElementById('btn-cargar').addEventListener('click', cargarDesdeLocalStorage);



