// frontend/src/ValidationContext.jsx
import { createContext } from 'react';

export const ValidationContext = createContext();

export const ValidationProvider = ({ children }) => {
    const regex = {
        // Formato IDXXXXX (5 dígitos) [cite: 52]
        id_poliza: /^ID\d{5}$/,
        // Formato matrícula española (4 números, 3 letras específicas) [cite: 56, 57]
        matricula: /^\d{4}[BCDFGHJKLMNPRSTVWXYZ]{3}$/ 
    };

    return (
        <ValidationContext.Provider value={regex}>
            {children}
        </ValidationContext.Provider>
    );
};