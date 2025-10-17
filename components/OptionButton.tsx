import React from 'react';

interface OptionButtonProps {
  text: string;
  onClick: (text: string) => void;
}

const OptionButton: React.FC<OptionButtonProps> = ({ text, onClick }) => {
  return (
    <button
      onClick={() => onClick(text)}
      title={`Select: ${text}`}
      className="bg-sky-600 hover:bg-sky-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors duration-200 ease-in-out mr-2 mb-2"
    >
      {text}
    </button>
  );
};

export default OptionButton;