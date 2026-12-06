
class FittingAppointment {
    constructor(clientName, clientEmail, fittingDate, suitModel, consent) {
        this.clientName = clientName;
        this.clientEmail = clientEmail;
        this.fittingDate = fittingDate;
        this.suitModel = suitModel;
        this.consent = consent;
        this.createdAt = new Date().toLocaleString('ru-RU');
    }

    printFormatted() {
        console.group('Новая заявка на примерку');
        console.log(`Клиент: ${this.clientName}`);
        console.log(`Email: ${this.clientEmail}`);
        console.log(`Дата примерки: ${this.fittingDate}`);
        console.log(`Модель костюма: ${this.suitModel}`);
        console.log(`Согласие на обработку данных: ${this.consent ? 'Да' : 'Нет'}`);
        console.log(`Время оформления: ${this.createdAt}`);
        console.groupEnd();
    }

    async send() {
        const response = await fetch(
            'http://localhost:8000/appointments',
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(this)
            }
        );

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        return await response.json();
    }
}

class FormValidator {
    constructor(form) {
        this.form = form;

        this.fields = {
            clientName: document.getElementById('clientName'),
            clientEmail: document.getElementById('clientEmail'),
            fittingDate: document.getElementById('fittingDate'),
            suitModel: document.getElementById('suitModel'),
            consent: document.getElementById('consent')
        };

        this.init();
    }

    // Регистрация обработчиков событий
    init() {
        this.fields.fittingDate.min = this.getToday();

        Object.entries(this.fields).forEach(([id, field]) => {
            const eventType =
                field.type === 'checkbox' ||
                    field.type === 'date' ||
                    field.tagName === 'SELECT'
                    ? 'change'
                    : 'input';

            field.addEventListener(eventType, () => {
                this.validateField(id);
            });

            field.addEventListener('blur', () => {
                this.validateField(id);
            });
        });
    }

    // Получение текущей даты в формате YYYY-MM-DD
    getToday() {
        const date = new Date();

        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');

        return `${year}-${month}-${day}`;
    }

    // Проверка отдельного поля
    validateField(id) {
        const field = this.fields[id];
        const value = field.value.trim();

        let isValid = false;
        let message = '';

        switch (id) {
            case 'clientName':
                isValid =
                    /^[А-Яа-яЁёA-Za-z -]{2,60}$/.test(value) &&
                    /[А-Яа-яЁёA-Za-z]/.test(value);

                message = isValid
                    ? 'Имя введено корректно.'
                    : 'Введите имя от 2 до 60 символов без цифр.';
                break;

            case 'clientEmail':
                isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

                message = isValid
                    ? 'Электронная почта введена корректно.'
                    : 'Введите корректный адрес электронной почты.';
                break;

            case 'fittingDate':
                isValid = value !== '' && value >= this.getToday();

                message = isValid
                    ? 'Дата выбрана корректно.'
                    : 'Выберите сегодняшнюю или будущую дату.';
                break;

            case 'suitModel':
                isValid = field.selectedIndex >= 0 && value !== '';

                message = isValid
                    ? 'Модель костюма выбрана.'
                    : 'Выберите модель костюма.';
                break;

            case 'consent':
                isValid = field.checked;

                message = isValid
                    ? 'Согласие получено.'
                    : 'Необходимо согласие на обработку данных.';
                break;
        }

        this.showHint(id, message, isValid);

        return isValid;
    }

    // Отображение подсказки и изменение оформления поля
    showHint(id, message, isValid) {
        const field = this.fields[id];
        const hint = document.getElementById(`${id}Hint`);

        hint.textContent = message;

        hint.classList.toggle(
            'fitting-form__hint--success', isValid
        );

        hint.classList.toggle(
            'fitting-form__hint--error', !isValid
        );

        if (field.type !== 'checkbox') {
            const baseClass = field.tagName === 'SELECT'
                ? 'fitting-form__select'
                : 'fitting-form__input';

            field.classList.toggle(`${baseClass}--valid`, isValid);
            field.classList.toggle(`${baseClass}--invalid`, !isValid);
        }

        field.setAttribute('aria-invalid', String(!isValid));
    }

    // Проверка всех полей формы
    validateAll() {
        let isValid = true;

        Object.keys(this.fields).forEach(id => {
            if (!this.validateField(id)) {
                isValid = false;
            }
        });

        return isValid;
    }

    // Очистка подсказок после успешной отправки
    clearHints() {
        Object.entries(this.fields).forEach(([id, field]) => {
            const hint = document.getElementById(`${id}Hint`);

            hint.textContent = '';

            hint.classList.remove(
                'fitting-form__hint--success',
                'fitting-form__hint--error'
            );

            field.classList.remove(
                'fitting-form__input--valid',
                'fitting-form__input--invalid',
                'fitting-form__select--valid',
                'fitting-form__select--invalid'
            );

            field.removeAttribute('aria-invalid');
        });
    }
}

const fittingForm = document.getElementById('fittingForm');
const formStatus = document.getElementById('formStatus');

const validator = new FormValidator(fittingForm);


fittingForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    formStatus.classList.remove(
        'fitting-form__status--success',
        'fitting-form__status--error'
    );

    // Проверка формы перед отправкой
    if (!validator.validateAll()) {
        formStatus.textContent = 'Исправьте ошибки в форме.';
        formStatus.classList.add('fitting-form__status--error');
        return;
    }

    // Создание объекта заявки
    const appointment = new FittingAppointment(
        document.getElementById('clientName').value.trim(),
        document.getElementById('clientEmail').value.trim(),
        document.getElementById('fittingDate').value,
        document.getElementById('suitModel').value,
        document.getElementById('consent').checked
    );

    const submitButton = fittingForm.querySelector(
        'button[type="submit"]'
    );

    // Блокировка повторной отправки
    submitButton.disabled = true;
    formStatus.textContent = 'Отправка заявки...';

    try {
        // Асинхронная отправка заявки
        const result = await appointment.send();

        if (!result.success) {
            throw new Error('Сервер не подтвердил отправку.');
        }

        appointment.printFormatted();

        formStatus.textContent =
            `Спасибо, ${appointment.clientName}! ${result.message}`;

        formStatus.classList.add(
            'fitting-form__status--success'
        );

        fittingForm.reset();
        validator.clearHints();

    } catch (error) {
        console.error('Ошибка отправки заявки:', error);

        formStatus.textContent =
            'Не удалось отправить заявку. Попробуйте позже.';

        formStatus.classList.add(
            'fitting-form__status--error'
        );

    } finally {
        submitButton.disabled = false;
    }
});
