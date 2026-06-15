import * as readline from 'readline';
import { DatabaseManager } from './DatabaseManager';

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const db = new DatabaseManager();

function askQuestion(query: string): Promise<string> {
    return new Promise(resolve => rl.question(query, resolve));
}

async function getValidName(prompt: string): Promise<string> {
    while (true) {
        const name = await askQuestion(prompt);
        const nameRegex = /^[a-zA-Zа-яА-ЯіІїЇєЄґҐ'\s-]+$/;
        
        if (!name.trim()) {
            console.log('[!] Помилка: ПІБ не може бути порожнім. Спробуйте ще раз.');
        } else if (!nameRegex.test(name)) {
            console.log('[!] Помилка: ПІБ може містити лише літери. Цифри та спецсимволи заборонені!');
        } else {
            return name.trim();
        }
    }
}

async function getValidDate(prompt: string): Promise<string> {
    while (true) {
        const date = await askQuestion(prompt);
        const dateRegex = /^\d{2}\.\d{2}\.\d{4}$/;
        
        if (!dateRegex.test(date)) {
            console.log('[!] Помилка: Введіть дату суворо у форматі ДД.ММ.РРРР (наприклад, 11.09.2001).');
        } else {
            return date.trim();
        }
    }
}

async function getValidPhone(prompt: string): Promise<string> {
    while (true) {
        const phone = await askQuestion(prompt);
        const phoneRegex = /^\+38\d{10}$/;
        
        if (!phoneRegex.test(phone)) {
            console.log('[!] Помилка: Введіть телефон суворо у форматі +38XXXXXXXXXX (наприклад, +380991234567).');
        } else {
            return phone.trim();
        }
    }
}

async function getValidId(prompt: string): Promise<number> {
    while (true) {
        const input = await askQuestion(prompt);
        const id = parseInt(input);
        if (isNaN(id) || id <= 0) {
            console.log('[!] Помилка: введіть коректне число');
        } else {
            return id;
        }
    }
}

async function getValidGrades(prompt: string): Promise<number[]> {
    while (true) {
        const gradesInput = await askQuestion(prompt);
        if (!gradesInput.trim()) return [];

        const parsed = gradesInput.trim().split(/\s+/).map(Number);
        
        if (parsed.some(isNaN) || parsed.some(g => g < 1 || g > 100)) {
            console.log('[!] Помилка: введіть коректні числа від 1 до 100 через пробіл');
        } else {
            return parsed;
        }
    }
}

async function startApp() {
    await db.loadData();
    showMenu();
}

async function showMenu() {
    console.log('\n=====================================================');
    console.log("      СИСТЕМА 'ДОВІДНИК КУРАТОРА'      ");
    console.log('=====================================================');
    console.log('  [1] Перегляд повної бази групи');
    console.log('  [2] Реєстрація нового студента');
    console.log('  [3] Редагування та оновлення даних');
    console.log('  [4] Видалення студента з довідника');
    console.log('  [5] Перегляд зведеної аналітики успішності');
    console.log('  [0] Завершення роботи застосунку');
    console.log('=====================================================');
    
    const choice = await askQuestion('Введіть номер бажаної операції (0-5): ');

    switch (choice.trim()) {
        case '1': await showAllStudents(); break;
        case '2': await registerStudent(); break;
        case '3': await updateStudent(); break;
        case '4': await deleteStudent(); break;
        case '5': await showAnalytics(); break;
        case '0': 
            await db.saveData();
            console.log('Роботу завершено. Усі зміни збережено!');
            rl.close();
            return;
        default:
            console.log('[!] Невірний вибір. Спробуйте ще раз.');
            await showMenu();
            break;
    }
}

// 1
async function showAllStudents() {
    console.clear();
    const students = db.getStudents();
    if (students.length === 0) {
        console.log('База даних порожня.');
    } else {
        console.table(students.map(s => ({
            'ID': s.id,
            'ПІБ студента': s.fullName,
            'Дата народження': s.birthDate,
            'Номер телефону': s.phone,
            'GPA': db.getAverageGrade(s.grades)
        })));
    }
    await askQuestion('Натисніть Enter для повернення в головне меню...');
    await showMenu();
}

// 2
async function registerStudent() {
    console.clear();
    console.log('--- Реєстрація нового студента ---');
    const fullName = await getValidName('Введіть ПІБ студента: ');
    const birthDate = await getValidDate('Введіть дату народження (ДД.ММ.РРРР): ');
    const phone = await getValidPhone('Введіть телефон (+38XXXXXXXXXX): ');
    const grades = await getValidGrades('Введіть оцінки через пробіл: ');

    db.addStudent({ fullName, birthDate, phone, grades });
    await db.saveData();
    console.log('\x1b[32m[+] Студента успішно додано до бази даних групи!\x1b[0m');
    await showMenu();
}

// 3
async function updateStudent() {
    console.clear();
    const id = await getValidId('Введіть ID студента для редагування: ');
    const student = db.getStudentById(id);
    
    if (!student) {
        console.log(`[!] Студента з ID ${id} не знайдено в базі даних групи`);
    } else {
        console.log(`\nПоточні дані: ПІБ: ${student.fullName}, Дата: ${student.birthDate}, Тел: ${student.phone}`);
        console.log('Що бажаєте змінити?');
        console.log('1 - ПІБ');
        console.log('2 - Дата народження');
        console.log('3 - Телефон');
        console.log('4 - Додати нову оцінку');
        
        const field = await askQuestion('Ваш вибір: ');
        if (field === '1') {
            db.updateStudent(id, { fullName: await getValidName('Нове ПІБ: ') });
            console.log('\x1b[32m[+] Дані успішно оновлено!\x1b[0m');
        } else if (field === '2') {
            db.updateStudent(id, { birthDate: await getValidDate('Нова дата (ДД.ММ.РРРР): ') });
            console.log('\x1b[32m[+] Дані успішно оновлено!\x1b[0m');
        } else if (field === '3') {
            db.updateStudent(id, { phone: await getValidPhone('Новий телефон (+38XXXXXXXXXX): ') });
            console.log('\x1b[32m[+] Дані успішно оновлено!\x1b[0m');
        } else if (field === '4') {
            while (true) {
                const gInput = await askQuestion('Нова оцінка: ');
                const g = parseInt(gInput);
                if (isNaN(g)) {
                    console.log('[!] Помилка: введіть коректне число');
                } else {
                    db.updateStudent(id, { grades: [...student.grades, g] });
                    console.log('\x1b[32m[+] Дані успішно оновлено!\x1b[0m');
                    break;
                }
            }
        } else {
            console.log('[!] Невірний вибір.');
        }
        await db.saveData();
    }
    await showMenu();
}

// 4
async function deleteStudent() {
    console.clear();
    const id = await getValidId('Введіть ID студента для видалення: ');
    if (!db.getStudentById(id)) {
        console.log(`[!] Студента з ID ${id} не знайдено в базі даних групи`);
    } else {
        const confirm = await askQuestion('[?] Ви дійсно бажаєте видалити цього студента з бази? (Y/N): ');
        if (confirm.toLowerCase() === 'y' || confirm.toLowerCase() === 'н') {
            db.deleteStudent(id);
            await db.saveData();
            console.log('\x1b[32m[+] Запис успішно видалено.\x1b[0m');
        } else {
            console.log('Видалення скасовано.');
        }
    }
    await showMenu();
}

// 5
async function showAnalytics() {
    console.clear();
    console.log('--- Зведена аналітика успішності ---');
    const students = db.getStudents();
    if (students.length === 0) {
        console.log('База порожня. Неможливо розрахувати статистику.');
    } else {
        students.forEach(s => {
            console.log(`${s.fullName} - GPA: ${db.getAverageGrade(s.grades)}`);
        });
        console.log('------------------------------------');
        console.log(`Загальний рейтинг групи: ${db.getGroupRating()}`);
        console.log('------------------------------------');
    }
    await askQuestion('Натисніть Enter для повернення в головне меню...');
    await showMenu();
}

startApp();