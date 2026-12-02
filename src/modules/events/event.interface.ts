export interface CreateEventInputData {
    title: string;
    description: string;
    category: string;
    date: string;
    location: string;
    total_seats: number;
    price: number;
}

export type UpdateEventInputData = Partial<CreateEventInputData>;