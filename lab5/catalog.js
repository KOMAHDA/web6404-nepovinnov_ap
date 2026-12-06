
class SuitCatalog {
    constructor(url, refreshInterval) {
        this.url = url;
        this.refreshInterval = refreshInterval;

        this.tableBody = document.getElementById('priceTableBody');
        this.status = document.getElementById('catalogStatus');
        this.refreshButton = document.getElementById('refreshCatalog');

        this.isLoading = false;
        this.timer = null;
    }

    // Асинхронное получение данных с сервера
    async load() {
        if (this.isLoading) {
            return;
        }

        this.isLoading = true;
        this.refreshButton.disabled = true;

        this.showStatus('Загрузка данных...');

        try {
            const response = await fetch(this.url, {
                cache: 'no-store'
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const result = await response.json();

            if (!Array.isArray(result.data)) {
                throw new Error('Некорректный формат данных');
            }

            this.render(result.data);
            this.updateCardPrices(result.data);

            const updateTime = new Date().toLocaleTimeString('ru-RU');

            this.showStatus(
                `Последнее обновление: ${updateTime}`,
                'success'
            );

        } catch (error) {
            console.error('Ошибка загрузки каталога:', error);

            const message = this.tableBody.rows.length > 0
                ? 'Не удалось обновить данные. Отображаются предыдущие значения.'
                : 'Не удалось загрузить каталог. Проверьте подключение к серверу.';

            this.showStatus(message, 'error');

        } finally {
            this.isLoading = false;
            this.refreshButton.disabled = false;
        }
    }

    // Формирование строк таблицы
    render(suits) {
        const fragment = document.createDocumentFragment();

        suits.forEach(suit => {
            const row = document.createElement('tr');

            row.appendChild(
                this.createCell(suit.name, 'left')
            );

            row.appendChild(
                this.createCell(suit.material, 'left')
            );

            row.appendChild(
                this.createCell(
                    this.formatDays(suit.productionDays),
                    'center'
                )
            );

            row.appendChild(
                this.createCell(
                    `${suit.price.toLocaleString('ru-RU')} руб.`,
                    'right'
                )
            );

            fragment.appendChild(row);
        });

        this.tableBody.replaceChildren(fragment);
    }

    // Создание отдельной ячейки таблицы
    createCell(value, alignment) {
        const cell = document.createElement('td');

        cell.className =
            `price-table__cell price-table__cell--${alignment}`;

        cell.textContent = value;

        return cell;
    }

    // Форматирование срока пошива
    formatDays(days) {
        const lastDigit = days % 10;
        const lastTwoDigits = days % 100;

        if (lastTwoDigits >= 11 && lastTwoDigits <= 14) {
            return `${days} дней`;
        }

        if (lastDigit === 1) {
            return `${days} день`;
        }

        if (lastDigit >= 2 && lastDigit <= 4) {
            return `${days} дня`;
        }

        return `${days} дней`;
    }

    // Отображение состояния загрузки
    showStatus(message, type = '') {
        this.status.textContent = message;

        this.status.classList.remove(
            'price-table__status--success',
            'price-table__status--error'
        );

        if (type !== '') {
            this.status.classList.add(
                `price-table__status--${type}`
            );
        }
    }

    // Запуск автоматического обновления
    start() {
        if (this.timer !== null) {
            return;
        }

        this.refreshButton.addEventListener('click', () => {
            this.load();
        });

        this.load();

        this.timer = setInterval(() => {
            this.load();
        }, this.refreshInterval);
    }

    updateCardPrices(suits) {
        const priceElements = document.querySelectorAll(
            '.catalog-grid__price[data-suit-id]'
        );

        priceElements.forEach(element => {
            const suitId = Number(element.dataset.suitId);

            const suit = suits.find(item => item.id === suitId);

            element.textContent = suit
                ? `${suit.price.toLocaleString('ru-RU')} руб.`
                : 'Цена недоступна';
        });
    }
}

// Создание каталога и запуск загрузки
const catalog = new SuitCatalog(
    'http://localhost:8000/suits',
    5 * 60 * 1000
);

catalog.start();
