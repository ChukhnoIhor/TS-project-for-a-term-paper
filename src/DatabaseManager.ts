import * as fs from 'fs/promises';
import { Student } from './types';

export class DatabaseManager {
    private filePath: string = './data/students.json';
    private students: Student[] = [];

    async loadData(): Promise<void> {
        try {
            const data = await fs.readFile(this.filePath, 'utf-8');
            this.students = JSON.parse(data);
        } catch (error: any) {
            if (error.code === 'ENOENT') {
                await this.saveData();
            } else {
                console.error('[!] Помилка завантаження даних:', error.message);
            }
        }
    }

    async saveData(): Promise<void> {
        await fs.writeFile(this.filePath, JSON.stringify(this.students, null, 4), 'utf-8');
    }

    getStudents(): Student[] {
        return this.students;
    }

    addStudent(student: Omit<Student, 'id'>): void {
        const id = this.students.length > 0 ? Math.max(...this.students.map(s => s.id)) + 1 : 1;
        this.students.push({ id, ...student });
    }

    getStudentById(id: number): Student | undefined {
        return this.students.find(s => s.id === id);
    }

    updateStudent(id: number, updatedData: Partial<Student>): boolean {
        const index = this.students.findIndex(s => s.id === id);
        if (index !== -1) {
            this.students[index] = { ...this.students[index], ...updatedData };
            return true;
        }
        return false;
    }

    deleteStudent(id: number): boolean {
        const index = this.students.findIndex(s => s.id === id);
        if (index !== -1) {
            this.students.splice(index, 1);
            return true;
        }
        return false;
    }

    getAverageGrade(grades: number[]): number {
        if (grades.length === 0) return 0;
        const sum = grades.reduce((a, b) => a + b, 0);
        return Math.round((sum / grades.length) * 100) / 100;
    }

    getGroupRating(): number {
        if (this.students.length === 0) return 0;
        let sum = 0;
        for (const s of this.students) {
            sum += this.getAverageGrade(s.grades);
        }
        return Math.round((sum / this.students.length) * 100) / 100;
    }
}