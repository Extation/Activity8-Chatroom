import React from 'react';
import '../CustomDialog.css';

interface CustomDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  type: 'alert' | 'confirm';
  onConfirm: () => void;
  onCancel?: () => void;
}

export const CustomDialog: React.FC<CustomDialogProps> = ({
  isOpen,
  title,
  message,
  type,
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <div className="custom-dialog-overlay" onClick={type === 'alert' ? onConfirm : onCancel}>
      <div className="custom-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="custom-dialog-header">
          <h3>{title}</h3>
        </div>
        <div className="custom-dialog-body">
          <p>{message}</p>
        </div>
        <div className="custom-dialog-footer">
          {type === 'confirm' ? (
            <>
              <button className="btn-dialog-cancel" onClick={onCancel}>
                Cancel
              </button>
              <button className="btn-dialog-confirm" onClick={onConfirm}>
                Confirm
              </button>
            </>
          ) : (
            <button className="btn-dialog-ok" onClick={onConfirm}>
              OK
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
