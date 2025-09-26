# Switch2JETBRAIN

[中文](README_zh.md)

> 💡 Recommended to use with [Switch2Cursor](https://github.com/qczone/switch2cursor) in IDEA

[![Visual Studio Marketplace](https://img.shields.io/visual-studio-marketplace/v/qczone.switch2jetbrain?label=VS%20Marketplace&style=for-the-badge&logo=visual-studio-code)](https://marketplace.visualstudio.com/items?itemName=qczone.switch2jetbrain)
[![Downloads](https://img.shields.io/visual-studio-marketplace/d/qczone.switch2jetbrain?style=for-the-badge&logo=visual-studio-code)](https://marketplace.visualstudio.com/items?itemName=qczone.switch2jetbrain)
[![License](https://img.shields.io/badge/license-MIT-blue.svg?style=for-the-badge)](LICENSE)

## 🔍 Project Overview

A Cursor extension that enhances development efficiency by enabling smooth switching between Cursor and IDEA

![Switch2JETBRAIN Demo](images/switch-show.gif)

## 🌟 Features

- 🚀 Seamless Editor Switching
  - One-click switching between Cursor and IDEA
  - Automatically positions to the same cursor location (line and column)
  - Perfectly maintains editing context without interrupting workflow
- ⌨️ Convenient Shortcut Support
  - macOS:
    - `Option+Shift+P` - Open project in IDEA
    - `Option+Shift+O` - Open current file in IDEA
  - Windows:
    - `Alt+Shift+P` - Open project in IDEA
    - `Alt+Shift+O` - Open current file in IDEA
- 🔧 Multiple Access Methods
  - Keyboard shortcuts
  - Editor context menu
  - File explorer context menu

## 🛠️ Installation Guide

### Method 1: Install from Extension Marketplace

1. Click [here](https://marketplace.visualstudio.com/items?itemName=qczone.switch2jetbrain) to install
2. Search for "Switch2JETBRAIN" in the Cursor extension marketplace and install

### Method 2: Local Installation

1. Download the latest extension package
2. In Cursor, select `Extensions` → `...` → `Install from VSIX`
3. Select the downloaded extension package to complete installation

## 🚀 Usage Instructions

### Basic Usage

#### Open Project

- Shortcut: `Alt+Shift+P`
- Context Menu: Right-click in file explorer → `Open Project in Jetbrains`

#### Open Current File

- Shortcut: `Alt+Shift+O`
- Context Menu:
  - Right-click in editor → `Open File in Jetbrains`
  - Right-click in file explorer → `Open File in Jetbrains`

### Configuration

Open Cursor settings, click `General` → `Editor` → `open editor settings` → `Extensions` → `Switch2JETBRAIN` → `Idea Path`

- macOS: Automatically traverses common IDEA installation paths
- Windows: Default `C:\Program Files\JetBrains\IntelliJ IDEA\bin\idea64.exe`
- Linux: Default `idea`

### Requirements

- Cursor 1.93.1+
- IntelliJ IDEA or other JetBrains IDEs

## 🧑‍💻 Developer Guide

Issues and Pull Requests are welcome to improve this extension.

## 🙋 FAQ

### 1. No jump to IDEA after using shortcut/right-click menu?

Please check the following steps:

1. Open Cursor settings, click `General` → `Editor` → `open editor settings` → `Extensions` → `Switch2JETBRAIN`
2. Verify that Idea Path is correctly configured to IDEA's executable path

### 2. Does it support jumping to other IDEs?

Yes, you can configure Idea Path to the executable path of other JetBrains IDEs

### 3. How to define different IDEs for different projects?

You can configure IDE paths separately for each workspace:

1. Open Cursor settings, click `General` → `Editor` → `open editor settings`
2. Select the `Workspace` tab
3. Navigate to `Extensions` → `Switch2JETBRAIN` → `ideaPath`
4. Enter the IDE path needed for that project

Configuration examples:

- Frontend project: Configure WebStorm path
- Spring Boot project: Configure IDEA path
- Python project: Configure PyCharm path

## 📄 License

This project is licensed under the [MIT License](LICENSE)

## 📮 Feedback

If you encounter issues or have suggestions, please provide feedback through:

- [Submit GitHub Issue](https://github.com/qczone/switch2jetbrain/issues) 

## 🌟 Star History

[![Star History Chart](https://api.star-history.com/svg?repos=qczone/switch2jetbrain&type=Date)](https://star-history.com/#qczone/switch2jetbrain&Date)