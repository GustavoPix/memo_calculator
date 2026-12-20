<template>
	<div class="calculator" @mousedown="onContainerMouseDown">
		<ul>
			<li
				class="calculator-line"
				:class="{'active': isActive == i}"
				v-for="(line, i) in lines"
				:key="'calc_line_' + i"
				@click="setFocusInput(i)"
			>
				<div class="top">
					<p class="line">{{ i }}.</p>
					<div class="input-wrap">
							<div class="highlight" aria-hidden="true" v-html="highlightLine(line, i)"></div>
							<input
							type="text"
							class="input"
							v-model="line.text"
							:ref="'calc_line_' + i"
							:i="i"
							@focus="focus(i)"
							@blur="blur()"
							@keyup="inputEventUp(i, $event)"
							@keydown="inputEventDown(i, $event)"
							>
						</div>
						<p class="result">{{ line.result }}</p>
				</div>
			</li>
		</ul>
		<transition name="toast">
			<div class="toast" v-if="toast.visible">{{ toast.message }}</div>
		</transition>
	</div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { evaluate, format } from 'mathjs';

const MAX_HISTORY_STEPS = 30;
const RESULT_PRECISION = 14;
const TOAST_DURATION_MS = 1600;
const VARIABLE_COLOR = '#4F9BE0';

interface Line {
	text: string;
	result: number | string;
	variable?: string;
	usedVariable?: string[];
	expression?: string;
}

interface Variables {
  [key: string]: any;
}

export default defineComponent({
	props: {
		visible: { type: Boolean, default: true }
	},
	data(){
		return {
			isActive: 0,
				lastActive: 0,
			lines: [] as Line[],
			pressedKeys: [] as string[],
				history: [] as string[][],
				historyIndex: -1,
				toast: { visible: false, message: '' },
				toastTimer: undefined as ReturnType<typeof setTimeout> | undefined
		}
	},
	watch: {
		visible(value: boolean) {
			if (value) {
				this.focusCurrent();
			}
		}
	},
	computed: {
		isFocused() {
			return (index: number) => this.isActive === index;
		}
	},
	methods: {
		pushLine() {
			this.lines.push({
				text: '',
				result: 0
			});
		},
		focus(index: number) {
			this.isActive = index;
			this.lastActive = index;
		},
		blur() {
			this.isActive = -1;
		},
		onContainerMouseDown(event: MouseEvent) {
			if ((event.target as HTMLElement).tagName === 'INPUT') {
				return;
			}
			// clicking anywhere else keeps the cursor in the calculator
			event.preventDefault();
			const li = (event.target as HTMLElement).closest('li');
			if (!li) {
				this.setFocusInput(this.lines.length - 1);
			}
		},
		onWindowFocus() {
			if (this.visible && document.activeElement?.tagName !== 'INPUT') {
				this.focusCurrent();
			}
		},
		focusCurrent() {
			const index = Math.min(Math.max(this.lastActive, 0), this.lines.length - 1);
			this.setFocusInput(index);
		},
		inputEventUp(index: number, event: KeyboardEvent) {
			this.checkChangeLineKey(event);
			if (index === this.lines.length - 1) {
				this.checkAddLine();
			}
			if (this.lines.length > 1) {
				this.checkTwoLinesEmpty(index);
			}
			this.prepareLineContext(index);
			this.saveHistory();

			let indexKeyToRemove = this.pressedKeys.indexOf(event.key);
			if (indexKeyToRemove !== -1) {
				this.pressedKeys.splice(indexKeyToRemove, 1);
			}
		},
		inputEventDown(index: number, event: KeyboardEvent) {
			if (!this.pressedKeys.includes(event.key)) {
				this.pressedKeys.push(event.key);
			}
			if (this.shortkeyEvent(event)) {
				return;
			}
		},
		showToast(message: string) {
				this.toast.message = message;
				this.toast.visible = true;
				clearTimeout(this.toastTimer);
				this.toastTimer = setTimeout(() => {
					this.toast.visible = false;
				}, TOAST_DURATION_MS);
			},
			escapeHtml(text: string) {
				return text
					.replace(/&/g, '&amp;')
					.replace(/</g, '&lt;')
					.replace(/>/g, '&gt;');
			},
			highlightLine(line: Line, index: number) {
				const known = new Set<string>();
				for (let i = 0; i < index; i++) {
					const variable = this.lines[i].variable;
					if (variable) known.add(variable);
				}
				if (line.variable) known.add(line.variable);
				return line.text
					.split(/([a-zA-Z_]+)/)
					.map((part) => {
						const safe = this.escapeHtml(part);
						return known.has(part) ? '<span class="var" style="color:' + VARIABLE_COLOR + ';font-weight:bold">' + safe + '</span>' : safe;
					})
					.join('');
			},
			saveHistory() {
				const texts = this.lines.map((line) => line.text);
				const current = this.history[this.historyIndex];
				if (current && current.length === texts.length && current.every((t, i) => t === texts[i])) {
					return;
				}
				this.history = this.history.slice(0, this.historyIndex + 1);
				this.history.push(texts);
				if (this.history.length > MAX_HISTORY_STEPS + 1) {
					this.history.shift();
				}
				this.historyIndex = this.history.length - 1;
			},
			restoreHistory(texts: string[]) {
				this.lines = texts.map((text) => ({ text, result: 0 }));
				if (this.lines.length === 0 || this.lines[this.lines.length - 1].text.trim() !== '') {
					this.pushLine();
				}
				this.lines.forEach((_, i) => this.prepareLineContext(i));
				this.setFocusInput(Math.min(Math.max(this.isActive, 0), this.lines.length - 1));
			},
			shortkeyUndo() {
				if (this.historyIndex <= 0) {
					this.showToast('Nothing to undo');
					return;
				}
				this.historyIndex--;
				this.restoreHistory(this.history[this.historyIndex]);
				this.showToast('Undo');
			},
			shortkeyRedo() {
				if (this.historyIndex >= this.history.length - 1) {
					this.showToast('Nothing to redo');
					return;
				}
				this.historyIndex++;
				this.restoreHistory(this.history[this.historyIndex]);
				this.showToast('Redo');
			},
			roundResult(result: any) {
				if (typeof result === 'number') {
					return parseFloat(result.toPrecision(RESULT_PRECISION));
				}
				return format(result, { precision: RESULT_PRECISION });
			},
			shortkeyEvent(event: KeyboardEvent) {

			let isShortkey:boolean = false;
			const key = event.key.toLowerCase();
			if (event.ctrlKey && key === 'z' && !event.shiftKey) {
				event.preventDefault();
				this.shortkeyUndo();
				isShortkey = true;
			}
			if (event.ctrlKey && (key === 'y' || (key === 'z' && event.shiftKey))) {
				event.preventDefault();
				this.shortkeyRedo();
				isShortkey = true;
			}
			if (event.key === 'c' && this.pressedKeys.includes('Control')) {
				this.shortkeyCopy();
				isShortkey = true;
			}
			if (event.key === 'Backspace' && this.pressedKeys.includes('Control')) {
				this.shortkeyClearLine();
				isShortkey = true;
			}
			if (event.key === 'Enter' && this.pressedKeys.includes('Control')) {
				this.shortcodeCloneResult();
				isShortkey = true;
			}
			if (event.key === 'Escape') {
				this.shortcodeClearAll();
				isShortkey = true;
			}

			return isShortkey;
		},
		prepareLineContext(index: number) {
			let line = this.lines[index];
			if (line.text.trim() === '') {
				line.result = 0;
				return;
			}
			this.calcSetVariable(line, index);
			this.calcSetUsedVariable(line);
			let variables = this.calcGetUsedVariableValues(line, index);
			let expression = line.text;
			if (variables !== undefined) {
				expression = this.calcSetExpression(line, variables);
			}
			try {
				const invalidTypes = ['function'];
				line.expression = expression;
				let result = evaluate(expression);
				if (invalidTypes.includes(typeof result)) {
					throw new Error('Invalid result type');
				}
				line.result = this.roundResult(result);
			} catch (error) {
				line.result = 0;
			}
			this.calcUpdateNextLines(index);
		},
		calcSetVariable(line: Line, index: number) {
			let text = line.text.trim();
			let olderVariable = line.variable;
			if (!text.includes('=')) {
				line.variable = undefined;
				if (olderVariable) {
					this.calcUpdateRemoveNextLines(index, olderVariable);
				}
				return;
			}
			let variable = text.split('=')[0];
			variable = variable.replace(/\s/g, '');
			if (variable === '') {
				line.variable = undefined;
				if (olderVariable) {
					this.calcUpdateRemoveNextLines(index, olderVariable);
				}
				return;
			}
			if (variable === line.variable) {
				return;
			}
			line.variable = variable;
			if (olderVariable) {
				this.calcUpdateRemoveNextLines(index, olderVariable);
			}
			line.text = variable + '=' + text.split('=')[1];
		},
		calcSetUsedVariable(line: Line) {
			let text = line.text.trim();
			let maybeVariables:string[] = [];
			text = text.split('=')[1];
			if (text === undefined || text === '') {
				text = line.text.trim();
			}
			maybeVariables = text.match(/[a-zA-Z_]+/g) || [];
			line.usedVariable = maybeVariables;
		},
		calcGetUsedVariableValues(line: Line, index: number) {
			let variables: Variables = {};
			if (line.usedVariable === undefined) {
				return;
			}
			line.usedVariable.forEach((variable) => {
				let lines = this.lines.filter((line, i) => {
					return i < index && line.variable === variable;
				});
				if (lines.length === 0) {
					return;
				}
				let lineIndex = lines.length - 1;
				let value = lines[lineIndex].result;
				variables[variable] = value;
			});
			return variables;
		},
		calcSetExpression(line: Line, variables: Variables) {
			let text = line.text.trim();
			if (line.variable !== undefined) {
				text = text.split('=')[1];
			}
			if (line.usedVariable !== undefined) {
				line.usedVariable.forEach((variable) => {
					let value = variables[variable];
					if (value === undefined) {
						return;
					}
					text = text.replace(new RegExp(`\\b${variable}\\b`, 'g'), value.toString());
				});
			}
			return text;
		},
		calcUpdateNextLines(index: number) {
			let line = this.lines[index];
			if (line.variable === undefined) {
				return;
			}
			let variables: string[] = [];
			variables.push(line.variable);
			for (let i = index + 1; i < this.lines.length; i++) {
				let nextLine = this.lines[i];
				if (nextLine.usedVariable === undefined) {
					continue;
				}
				if (nextLine.usedVariable.includes(line.variable)) {
					this.prepareLineContext(i);
				}
			}
		},
		calcUpdateRemoveNextLines(index: number, onderVariable: string) {
			for (let i = index + 1; i < this.lines.length; i++) {
				let nextLine = this.lines[i];
				if (nextLine.usedVariable === undefined) {
					continue;
				}
				if (nextLine.usedVariable.includes(onderVariable)) {
					this.prepareLineContext(i);
				}
			}
			this.calcUpdateNextLines(index);
		},
		checkChangeLineKey(event: KeyboardEvent) {
			let acceptedKeys = ['ArrowUp', 'ArrowDown', 'Enter', 'Tab',];
			if (!acceptedKeys.includes(event.key)) {
				return;
			}
			event.preventDefault();
			switch (event.key) {
				case 'ArrowUp':
					this.changeLine(-1);
					break;
				case 'ArrowDown':
				case 'Tab':
					this.changeLine(1);
					break;
			}
			if (event.key === 'Enter' && !this.pressedKeys.includes('Control')) {
				this.changeLine(1);
			}
			if (event.key === 'Tab' && this.pressedKeys.includes('Shift')) {
				this.changeLine(-1);
			}
		},
		changeLine(direction: number) {
			if (direction !== 1 && direction !== -1) {
				return;
			}
			if (this.lines[this.isActive + direction]) {
				this.isActive += direction;
				this.$nextTick(() => {
    				this.setFocusInput(this.isActive);
				});
			}
		},
		checkAddLine() {
			if (this.lines[this.lines.length - 1].text.trim() !== '') {
				this.pushLine();
			}
		},
		checkTwoLinesEmpty(index: number) {
			if (this.lines[index].text.trim() !== '')
				return;
			if (index < this.lines.length - 1) {
				if (this.lines[index + 1].text.trim() === '') {
					this.lines.splice(index + 1, 1);
				}
			}
			if (index > 0) {
				if (this.lines[index - 1].text.trim() === '') {
					this.lines.splice(index - 1, 1);
				}
			}
			if (this.isActive > this.lines.length - 1) {
				this.setFocusInput(this.lines.length - 1);
			}
		},
		setFocusInput(index: number) {
			this.isActive = index;
			this.$nextTick(() => {
				const key = 'calc_line_' + index;
				const input = this.$refs[key] as HTMLInputElement[];
				if (input.length) {
					input[0].focus();
				}
			});
		},
		shortkeyCopy() {
			let line = this.lines[this.isActive];
			navigator.clipboard.writeText(line.result.toString());
			this.showToast('Copied: ' + line.result);
		},
		shortkeyClearLine() {
			let line = this.lines[this.isActive];
			line.text = '';
			this.prepareLineContext(this.isActive);
			this.saveHistory();
			this.showToast('Line cleared');
		},
		shortcodeCloneResult() {
			let line = this.lines[this.isActive];
			let result = line.result;
			this.lines[this.lines.length - 1].text = result.toString();
			this.prepareLineContext(this.lines.length - 1);
			this.pushLine();
			this.saveHistory();
			this.showToast('Result added as new line');
		},
		shortcodeClearAll() {
			this.lines = [];
			this.pushLine();
			this.setFocusInput(0);
			this.saveHistory();
			this.showToast('All lines cleared');
		}
	},
	beforeUnmount() {
		window.removeEventListener('focus', this.onWindowFocus);
	},
	mounted() {
		this.pushLine();
		this.saveHistory();
		this.setFocusInput(0);
		window.addEventListener('focus', this.onWindowFocus);
	}
});
</script>

<style lang="scss" scoped>
.calculator {
	background: #2b2d31;
	padding-top: 10px;
	overflow-y: auto;
	min-height: 1px;
	height: 100%;
	max-height: 100%;
	flex: 1;
}
.calculator-line{

	display: flex;
	flex-direction: column;

	.top{
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 10px;
		gap: 10px;
		cursor: text;
	}

	&.active{
		background: #313338;
	}
}
.line{
	color: #C3C3C3;
	font-size: 14px;
	text-align: left;
}
$text-color: #3FB27F;
$variable-color: #4F9BE0;

.input-wrap{
	position: relative;
	width: 100%;
	font-size: 14px;
}
.highlight{
	position: absolute;
	inset: 0;
	display: flex;
	align-items: center;
	white-space: pre;
	overflow: hidden;
	pointer-events: none;
	color: $text-color;
	font: inherit;

	:deep(.var){
		color: $variable-color;
	}
}
.input{
	position: relative;
	background: none;
	border: none;
	color: transparent;
	caret-color: $text-color;
	font: inherit;
	padding: 0;
	width: 100%;

	&:focus{
		outline: none;
	}
}

.result{
	color: #C3C3C3;
	font-size: 14px;
	text-align: right;
}

.toast{
	position: fixed;
	right: 16px;
	bottom: 16px;
	padding: 8px 14px;
	background: #1e1f22;
	color: #C3C3C3;
	border-left: 3px solid $text-color;
	border-radius: 4px;
	font-size: 13px;
	box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
	pointer-events: none;
	z-index: 10;
}
.toast-enter-active,
.toast-leave-active{
	transition: opacity 0.2s, transform 0.2s;
}
.toast-enter-from,
.toast-leave-to{
	opacity: 0;
	transform: translateY(8px);
}

.debug{
	width: 100%;
	display: flex;
	justify-content: space-between;
	font-size: 12px;
	color: #C3C3C3;
	gap: 10px;
}
</style>
