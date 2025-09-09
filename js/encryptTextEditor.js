
const createButtonContainer = (buttons) => {
  const buttonContainer = document.createElement('div');
  buttonContainer.className = 'button-container';
  buttons.forEach(button => {
    const buttonElement = document.createElement('button');
    buttonElement.className = button.className;
    buttonElement.textContent = button.textContent;
    buttonElement.addEventListener('click', button.onClick);
    buttonContainer.appendChild(buttonElement);
  });
  return buttonContainer;
}

const createTextArea = (props) => {
  const { value, readOnly } = props;
  const textArea = document.createElement('textarea');
  textArea.value = value;
  textArea.readOnly = readOnly;
  return textArea;
}

const createSwitchCheckbox = (props) => {
  const { checked, onChange } = props;
  const switchCheckboxContainer = document.createElement('div');
  switchCheckboxContainer.className = 'switch-checkbox-container';
  switchCheckboxContainer.style.display = 'flex';
  // switchCheckboxContainer.style.alignItems = 'right';
  switchCheckboxContainer.style.justifyContent = 'end';
  switchCheckboxContainer.style.width = '100%';

  const switchCheckbox = document.createElement('label');
  switchCheckbox.className = 'switch';

  const input = document.createElement('input');
  input.type = 'checkbox';
  input.checked = checked;
  input.addEventListener('change', onChange);

  switchCheckbox.appendChild(input);

  const span = document.createElement('span');
  span.className = 'slider';
  switchCheckbox.appendChild(span);

  switchCheckboxContainer.appendChild(switchCheckbox);

  return switchCheckboxContainer;
}

const createUlList = (props) => {
  const { items } = props;
  const ulList = document.createElement('ul');

  const renderLiContent = (isShown, content) => {
    return isShown ? content : '*'.repeat(content.length);
  }

  items.forEach(item => {
    let liShown = false;
    const li = document.createElement('li');

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.style.width = '2rem';
    checkbox.style.height = '2rem';

    checkbox.checked = liShown;
    checkbox.addEventListener('change', () => {
      liShown = checkbox.checked;
      span.textContent = renderLiContent(liShown, item);
    });

    const span = document.createElement('span');
    span.textContent = renderLiContent(liShown, item);
    span.style.paddingLeft = '10px';

    li.appendChild(checkbox);
    li.appendChild(span);

    ulList.appendChild(li);
  });
  return ulList;
}

// // // // // // // // //
// encrypt/decrypt text //
// // // // // // // // //

const encryptWithDelay = (text, password) => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        const value = encryptText(text, password);
        resolve(value);
      } catch (error) {
        reject(error);
      }
    }, 100);
  });
}

const decryptWithDelay = (text, password) => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        const value = decryptText(text, password);
        resolve(value);
      } catch (error) {
        reject(error);
      }
    }, 100);
  });
}

// // // // // // // //
// CEncryptTextEditor
// // // // // // // //

// switch on readyonly to show only input with the search btn 


class CEncryptTextEditor {
  constructor(props) {
    const { container, value, onSave, onLog } = props;
    this.container = container;
    if (!this.container) throw new Error('The container wasn\'t found by given id')
    this.encryptedValue = value;
    this.onSave = onSave;
    this.filePassword = undefined;
    this.isTextAreaReadOnly = false;
    this.onLog = onLog ? onLog : () => {
      console.log('onLog', arguments);
    };
  }

  showPasswordForm() {
    this.container.innerHTML = '';

    const passwordInput = document.createElement('input');
    passwordInput.type = 'password';

    const isCreate = this.encryptedValue === undefined;

    addLog(isCreate ? 'Create' : 'Open');

    const buttonContainer = createButtonContainer([{
      className: isCreate ? 'create-btn btn' : 'open-btn btn',
      textContent: isCreate ? 'Create' : 'Open',
      onClick: () => {
        if (isCreate) {
          addLog('Create Confirm');
          this.showConfirmPasswordForm({ password: passwordInput.value });
        } else {
          this.filePassword = passwordInput.value;
          this.onLog('Decrypting...');
          decryptWithDelay(this.encryptedValue, passwordInput.value).then(value => {
            this.showReadOnlyTextArea({ value });
            this.onLog('Decrypted');
          }).catch(error => {
            console.error(error);
            alert('Invalid password');
            this.onLog('Invalid password');
          });
        }
      }
    }])

    this.container.appendChild(passwordInput);
    this.container.appendChild(buttonContainer);
  }

  showConfirmPasswordForm(props) {
    const { password } = props;
    this.container.innerHTML = '';

    const confirmPasswordInput = document.createElement('input');
    confirmPasswordInput.type = 'password';

    const buttonContainer = createButtonContainer([{
      className: 'confirm-pass-btn btn',
      textContent: 'Confirm',
      onClick: () => {
        if (confirmPasswordInput.value !== password) {
          alert('Passwords are different');
        } else {
          this.filePassword = confirmPasswordInput.value;
          this.showEditTextArea({ value: '' });
        }
      }
    }]);
    this.container.appendChild(confirmPasswordInput);
    this.container.appendChild(buttonContainer);
  }

  showReadOnlyTextArea(props) {
    const { value } = props;
    this.container.innerHTML = '';

    const switchCheckbox = createSwitchCheckbox({
      checked: this.isTextAreaReadOnly,
      onChange: (e) => {
        this.isTextAreaReadOnly = e.target.checked;
        this.showReadOnlyTextArea({ value });
      }
    });

    this.container.appendChild(switchCheckbox);

    if (this.isTextAreaReadOnly) {
      const editTextArea = createTextArea({ value, readOnly: true });
    
      const buttonContainer = createButtonContainer([{
        className: 'edit-btn btn',
        textContent: 'Edit',
        onClick: () => {
          this.showEditTextArea({ value });
        }
      }]);
  
      this.container.appendChild(editTextArea);
      this.container.appendChild(buttonContainer);
    } else {
      const inputContainer = document.createElement('div');
      inputContainer.style.display = 'flex';

      const input = document.createElement('input');
      input.type = 'text';
      input.placeholder = 'Search...';
      input.style.flex = '1';

      inputContainer.appendChild(input);

      const ulListContainer = document.createElement('div');

      const button = document.createElement('button');
      button.className = 'btn';
      button.style.marginRight = '0';
      button.style.marginLeft = '10px';
      button.style.marginBottom = '8px';
      button.style.marginTop = '8px';

      button.textContent = 'Look up';
      button.addEventListener('click', () => {
        ulListContainer.innerHTML = '';
        const searchValue = input.value.toLocaleLowerCase();
        const items = value.split('\n').filter(line => {
          return line.includes(searchValue);
        });
        if (items.length === 0) {
          ulListContainer.innerHTML = 'No items found';
        } else {
          ulListContainer.appendChild(createUlList({ items }));
        }
      });

      inputContainer.appendChild(button);

      this.container.appendChild(inputContainer);
      this.container.appendChild(ulListContainer);
    }
  }

  showEditTextArea(props) {
    const { value } = props;
    this.container.innerHTML = '';

    const editTextArea = createTextArea({ value, readOnly: false });

    const buttonContainer = createButtonContainer([{
      className: 'save-btn btn',
      textContent: 'Save',
      onClick: () => {
        const newText = editTextArea.value

        this.onLog('Encrypting...');
        encryptWithDelay(newText, this.filePassword).then(value => {
          this.onSave(value);
          this.container.innerHTML = '...';
        }).catch(error => {
          console.error(error);
          alert('Error encrypting');
          this.onLog('Error encrypting');
        });    
      }
    }]);
    
    this.container.appendChild(editTextArea);
    this.container.appendChild(buttonContainer);
  }

  run() {
    this.showPasswordForm();
  }
}
