Option Explicit
Dim shell, folder, fs, q, nodeExe, rc
Set shell = CreateObject("WScript.Shell")
Set fs = CreateObject("Scripting.FileSystemObject")
folder = fs.GetParentFolderName(WScript.ScriptFullName)
shell.CurrentDirectory = folder
q = Chr(34)
nodeExe = shell.ExpandEnvironmentStrings("%ProgramFiles%") & "\nodejs\node.exe"
If Not fs.FileExists(nodeExe) Then nodeExe = "node.exe"
rc = shell.Run(q & nodeExe & q & " " & q & folder & "\launch.cjs" & q, 0, True)
If rc <> 0 Then MsgBox "Please fully quit Antigravity (including the tray), then try again. See launch.log for details.", 48, "Claudized Antigravity"
