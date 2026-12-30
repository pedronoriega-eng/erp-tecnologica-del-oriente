Option Explicit

' ==============================================================================
' MACRO DE REACOMODO AUTOMÁTICO EN CASCADA — ERP TECNOLÓGICA DEL ORIENTE (2027-1)
' Instrucciones de instalación en Excel (15 segundos):
'   1. Abre Oferta_Interactiva_TO_2027-1_Completa.xlsx (o Solo_Carga_Academica.xlsx)
'   2. Presiona Alt + F11 para abrir el editor de VBA
'   3. En el panel izquierdo, haz doble clic en: Hoja1 (1_Oferta_Interactiva_2027)
'   4. Pega todo este código y guarda el archivo como Libro habilitado para macros (.xlsm)
' ==============================================================================

Private Function HasTimeClash(ws As Worksheet, lastRow As Long, candName As String, momVal As String, dayVal As String, tStart As Double, tEnd As Double, ignoreRow1 As Long, ignoreRow2 As Long) As Boolean
    Dim i As Long
    For i = 2 To lastRow
        If i <> ignoreRow1 And i <> ignoreRow2 Then
            If CStr(ws.Cells(i, 20).Value) = candName Then
                If CStr(ws.Cells(i, 1).Value) = momVal And CStr(ws.Cells(i, 14).Value) = dayVal Then
                    Dim os As Double, oe As Double
                    os = CDbl(ws.Cells(i, 15).Value)
                    oe = CDbl(ws.Cells(i, 16).Value)
                    If (os < tEnd - 0.00001) And (oe > tStart + 0.00001) Then
                        HasTimeClash = True
                        Exit Function
                    End If
                End If
            End If
        End If
    Next i
    HasTimeClash = False
End Function

Private Function GetDocUsage(wsCarga As Worksheet, lastDocRow As Long, candName As String) As Double
    Dim i As Long
    For i = 2 To lastDocRow
        If CStr(wsCarga.Cells(i, 2).Value) = candName Then
            If IsNumeric(wsCarga.Cells(i, 21).Value) Then
                GetDocUsage = CDbl(wsCarga.Cells(i, 21).Value)
            Else
                GetDocUsage = 0
            End If
            Exit Function
        End If
    Next i
    GetDocUsage = 0
End Function

Private Function FindBestFreeReplacement(ws As Worksheet, wsListas As Worksheet, wsCarga As Worksheet, lastRow As Long, lastDocRow As Long, rowS1 As Long, rowS2 As Long, excludeDoc As String) As String
    Dim c As Long
    Dim cand As String
    Dim mom1 As String, day1 As String, st1 As Double, en1 As Double
    Dim mom2 As String, day2 As String, st2 As Double, en2 As Double

    mom1 = CStr(ws.Cells(rowS1, 1).Value)
    day1 = CStr(ws.Cells(rowS1, 14).Value)
    st1 = CDbl(ws.Cells(rowS1, 15).Value)
    en1 = CDbl(ws.Cells(rowS1, 16).Value)

    If rowS2 > 0 Then
        mom2 = CStr(ws.Cells(rowS2, 1).Value)
        day2 = CStr(ws.Cells(rowS2, 14).Value)
        st2 = CDbl(ws.Cells(rowS2, 15).Value)
        en2 = CDbl(ws.Cells(rowS2, 16).Value)
    End If

    ' Recorre los candidatos de 7_Listas_Desplegables (Cols C=3 .. V=22) en orden estricto de compatibilidad descendente
    For c = 3 To 22
        cand = Trim(CStr(wsListas.Cells(rowS1, c).Value))
        If cand = "" Then Exit For
        If cand <> excludeDoc Then
            If Not HasTimeClash(ws, lastRow, cand, mom1, day1, st1, en1, rowS1, rowS2) Then
                Dim okS2 As Boolean
                okS2 = True
                If rowS2 > 0 Then
                    If HasTimeClash(ws, lastRow, cand, mom2, day2, st2, en2, rowS1, rowS2) Then okS2 = False
                End If
                If okS2 Then
                    If GetDocUsage(wsCarga, lastDocRow, cand) < 0.96 Then
                        FindBestFreeReplacement = cand
                        Exit Function
                    End If
                End If
            End If
        End If
    Next c
    FindBestFreeReplacement = ""
End Function

Private Sub Worksheet_Change(ByVal Target As Range)
    If Target.CountLarge > 1 Then Exit Sub
    If Target.Column <> 20 Or Target.Row < 2 Then Exit Sub
    If Val(Me.Cells(Target.Row, 12).Value) <> 1 Then Exit Sub

    On Error GoTo SafeExit
    Application.EnableEvents = False
    Application.ScreenUpdating = False

    Dim wsListas As Worksheet, wsCarga As Worksheet
    Set wsListas = ThisWorkbook.Worksheets("7_Listas_Desplegables")
    Set wsCarga = ThisWorkbook.Worksheets("3_Carga_Consolidada_Docentes")

    Dim lockedRow As Long, lastRow As Long, lastDocRow As Long
    lockedRow = Target.Row
    lastRow = Me.Cells(Me.Rows.Count, 8).End(xlUp).Row
    lastDocRow = wsCarga.Cells(wsCarga.Rows.Count, 2).End(xlUp).Row

    Dim passNum As Long, r As Long, rowS2 As Long
    Dim movedAny As Boolean, needsMove As Boolean
    Dim movedCount As Long
    Dim logMsg As String
    movedCount = 0
    logMsg = ""

    For passNum = 1 To 15
        Application.Calculate
        movedAny = False
        For r = 2 To lastRow
            If r <> lockedRow And Val(Me.Cells(r, 12).Value) = 1 Then
                rowS2 = 0
                If r < lastRow Then
                    If Val(Me.Cells(r + 1, 12).Value) = 2 And CStr(Me.Cells(r + 1, 6).Value) = CStr(Me.Cells(r, 6).Value) Then
                        rowS2 = r + 1
                    End If
                End If

                needsMove = (CStr(Me.Cells(r, 28).Value) <> "OK") Or (CStr(Me.Cells(r, 31).Value) <> "OK")
                If (Not needsMove) And (rowS2 > 0) Then
                    If (CStr(Me.Cells(rowS2, 28).Value) <> "OK") Or (CStr(Me.Cells(rowS2, 31).Value) <> "OK") Then
                        needsMove = True
                    End If
                End If

                If needsMove Then
                    Dim oldDoc As String, newDoc As String
                    oldDoc = CStr(Me.Cells(r, 20).Value)
                    newDoc = FindBestFreeReplacement(Me, wsListas, wsCarga, lastRow, lastDocRow, r, rowS2, oldDoc)
                    If newDoc <> "" Then
                        Me.Cells(r, 20).Value = newDoc
                        movedCount = movedCount + 1
                        logMsg = logMsg & vbCrLf & "- " & CStr(Me.Cells(r, 7).Value) & " (" & CStr(Me.Cells(r, 8).Value) & "): " & oldDoc & " -> " & newDoc
                        movedAny = True
                        Exit For
                    End If
                End If
            End If
        Next r
        If Not movedAny Then Exit For
    Next passNum

    Application.Calculate
    If movedCount > 0 And Application.Interactive Then
        MsgBox "Reacomodo automatico completado (" & movedCount & " asignatura(s) reasignada(s) sin cruces):" & vbCrLf & logMsg, vbInformation, "ERP Tecnologica del Oriente - Reacomodo Automatico"
    End If

SafeExit:
    Application.ScreenUpdating = True
    Application.EnableEvents = True
End Sub
