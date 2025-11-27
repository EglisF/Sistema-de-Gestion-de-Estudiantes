 // Configuración de IndexedDB
        let db;
        const DB_NAME = 'EstudiantesDB';
        const STORE_NAME = 'estudiantes';

        // Inicializar la base de datos
        function initDB() {
            const request = indexedDB.open(DB_NAME, 1);

            request.onerror = function() {
                showAlert('Error al abrir la base de datos', 'error');
            };

            request.onsuccess = function(event) {
                db = event.target.result;
                loadAllStudents();
            };

            request.onupgradeneeded = function(event) {
                db = event.target.result;
                const objectStore = db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
                objectStore.createIndex('nombre', 'nombre', { unique: false });
                objectStore.createIndex('apellido', 'apellido', { unique: false });
                objectStore.createIndex('email', 'email', { unique: false });
                objectStore.createIndex('carrera', 'carrera', { unique: false });
            };
        }

        // Función para mostrar alertas
        function showAlert(message, type = 'success') {
            const alert = document.getElementById('alert');
            alert.className = `alert alert-${type}`;
            alert.textContent = message;
            alert.style.display = 'block';

            setTimeout(() => {
                alert.style.display = 'none';
            }, 4000);
        }

        // Crear o actualizar estudiante
        document.getElementById('studentForm').addEventListener('submit', function(e) {
            e.preventDefault();

            const student = {
                nombre: document.getElementById('nombre').value,
                apellido: document.getElementById('apellido').value,
                email: document.getElementById('email').value,
                telefono: document.getElementById('telefono').value,
                carrera: document.getElementById('carrera').value,
                semestre: parseInt(document.getElementById('semestre').value),
                notas: document.getElementById('notas').value,
                fechaRegistro: new Date().toISOString()
            };

            const studentId = document.getElementById('studentId').value;
            const transaction = db.transaction([STORE_NAME], 'readwrite');
            const objectStore = transaction.objectStore(STORE_NAME);

            let request;
            if (studentId) {
                student.id = parseInt(studentId);
                request = objectStore.put(student);
            } else {
                request = objectStore.add(student);
            }

            request.onsuccess = function() {
                showAlert(studentId ? '✓ Estudiante actualizado correctamente' : '✓ Estudiante registrado correctamente', 'success');
                clearForm();
                loadAllStudents();
            };

            request.onerror = function() {
                showAlert('✗ Error al guardar el estudiante', 'error');
            };
        });

        // Cargar todos los estudiantes
        function loadAllStudents() {
            const transaction = db.transaction([STORE_NAME], 'readonly');
            const objectStore = transaction.objectStore(STORE_NAME);
            const request = objectStore.getAll();

            request.onsuccess = function(event) {
                displayStudents(event.target.result);
            };

            request.onerror = function() {
                showAlert('Error al cargar los estudiantes', 'error');
            };
        }

        // Buscar estudiantes
        function searchStudents() {
            const searchTerm = document.getElementById('searchTerm').value.toLowerCase();
            
            if (!searchTerm) {
                loadAllStudents();
                return;
            }

            const transaction = db.transaction([STORE_NAME], 'readonly');
            const objectStore = transaction.objectStore(STORE_NAME);
            const request = objectStore.getAll();

            request.onsuccess = function(event) {
                const allStudents = event.target.result;
                const filteredStudents = allStudents.filter(student => 
                    student.nombre.toLowerCase().includes(searchTerm) ||
                    student.apellido.toLowerCase().includes(searchTerm) ||
                    student.email.toLowerCase().includes(searchTerm)
                );
                displayStudents(filteredStudents);
                
                if (filteredStudents.length === 0) {
                    showAlert('No se encontraron estudiantes con ese criterio de búsqueda', 'info');
                }
            };
        }

        // Mostrar estudiantes en la tabla
        function displayStudents(students) {
            const tbody = document.getElementById('studentsTableBody');
            
            if (students.length === 0) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="7" class="empty-state">
                            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path>
                            </svg>
                            <p>No hay estudiantes registrados. ¡Agregue el primero!</p>
                        </td>
                    </tr>
                `;
                return;
            }

            tbody.innerHTML = students.map(student => `
                <tr>
                    <td>${student.id}</td>
                    <td>${student.nombre}</td>
                    <td>${student.apellido}</td>
                    <td>${student.email}</td>
                    <td>${student.carrera}</td>
                    <td>${student.semestre}</td>
                    <td class="action-buttons">
                        <button class="btn btn-warning btn-small" onclick="editStudent(${student.id})">
                            ✎ Editar
                        </button>
                        <button class="btn btn-danger btn-small" onclick="deleteStudent(${student.id})">
                            🗑 Eliminar
                        </button>
                    </td>
                </tr>
            `).join('');
        }

        // Editar estudiante
        function editStudent(id) {
            const transaction = db.transaction([STORE_NAME], 'readonly');
            const objectStore = transaction.objectStore(STORE_NAME);
            const request = objectStore.get(id);

            request.onsuccess = function(event) {
                const student = event.target.result;
                
                document.getElementById('studentId').value = student.id;
                document.getElementById('nombre').value = student.nombre;
                document.getElementById('apellido').value = student.apellido;
                document.getElementById('email').value = student.email;
                document.getElementById('telefono').value = student.telefono || '';
                document.getElementById('carrera').value = student.carrera;
                document.getElementById('semestre').value = student.semestre;
                document.getElementById('notas').value = student.notas || '';

                window.scrollTo({ top: 0, behavior: 'smooth' });
                showAlert('Estudiante cargado para edición', 'info');
            };
        }

        // Eliminar estudiante
        function deleteStudent(id) {
            if (!confirm('¿Está seguro de que desea eliminar este estudiante?')) {
                return;
            }

            const transaction = db.transaction([STORE_NAME], 'readwrite');
            const objectStore = transaction.objectStore(STORE_NAME);
            const request = objectStore.delete(id);

            request.onsuccess = function() {
                showAlert('✓ Estudiante eliminado correctamente', 'success');
                loadAllStudents();
            };

            request.onerror = function() {
                showAlert('✗ Error al eliminar el estudiante', 'error');
            };
        }

        // Limpiar formulario
        function clearForm() {
            document.getElementById('studentForm').reset();
            document.getElementById('studentId').value = '';
        }

        // Event listener para búsqueda en tiempo real
        document.getElementById('searchTerm').addEventListener('input', function(e) {
            if (e.target.value === '') {
                loadAllStudents();
            }
        });

        // Inicializar la aplicación
        window.onload = function() {
            initDB();
        };